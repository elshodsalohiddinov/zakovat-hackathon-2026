"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, Save, Trash2 } from "lucide-react";
import type { OwnerRole } from "@/types/domain";
import { Breadcrumbs, Button, Callout, Card, Container, PageHeader, Skeleton } from "@/components/ui/basic";
import { Checkbox, FileDrop, Input, Select, Textarea } from "@/components/ui/form";
import { Stepper, useToast } from "@/components/ui/overlay";
import { FileRow } from "@/components/common/Files";
import { useHydrated } from "@/components/cases/shared";
import { type FormField, formFor } from "@/data/scenario-forms";
import { useScenarios } from "@/lib/db/hooks";
import { addAttachment, createCase } from "@/lib/db/repo";
import { storageMessage } from "@/lib/db/db";
import { ROLE_LABEL, fmtDate } from "@/lib/format";
import { formatAmount, parseAmount } from "@/lib/receipt/compare";
import { buildEvents, buildFacts, validateForm } from "@/lib/rules/scenario";
import { MAX_FILE_LABEL, newId, validateFile } from "@/lib/security/sanitize";

const STEPS = ["Vaziyat", "Faktlar", "Dalillar", "Tasdiqlash"];
const STORAGE_KEY = "dalilbox:wizard";

interface Draft {
  role: OwnerRole;
  slug: string;
  title: string;
  description: string;
  amount: string;
  purchaseDate: string;
  sellerName: string;
  sellerContact: string;
  extra: Record<string, string>;
}

const EMPTY: Draft = { role: "buyer", slug: "", title: "", description: "", amount: "", purchaseDate: "", sellerName: "", sellerContact: "", extra: {} };

interface PendingFile {
  id: string;
  file: File;
  source: string;
  date: string;
  note: string;
}

function loadDraft(): Draft {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY;
    const parsed = JSON.parse(raw) as Partial<Draft>;
    return { ...EMPTY, ...parsed, extra: { ...(parsed.extra ?? {}) } };
  } catch {
    return EMPTY;
  }
}

function WizardInner({ preselect }: { preselect: string }) {
  const router = useRouter();
  const toast = useToast();
  const scenarios = useScenarios();
  const [draft, setDraft] = useState<Draft>(() => {
    const d = loadDraft();
    return preselect ? { ...d, slug: preselect } : d;
  });
  const [step, setStep] = useState(0);
  const [files, setFiles] = useState<PendingFile[]>([]);
  const [fileError, setFileError] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [saved, setSaved] = useState(false);

  const scenario = scenarios.find((s) => s.slug === draft.slug);
  const extraFields: FormField[] = useMemo(() => (scenario && scenario.checkKind === "form" ? formFor(scenario.slug).filter((f) => !f.map) : []), [scenario]);
  const dirty = !saved && (draft.title !== "" || draft.description !== "" || files.length > 0);

  useEffect(() => {
    if (saved) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(draft));
    } catch {
      // localStorage to'lgan bo'lsa avtosaqlash o'tkazib yuboriladi
    }
  }, [draft, saved]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((p) => ({ ...p, [key]: value }));

  function validate(target: number): Record<string, string> {
    const e: Record<string, string> = {};
    if (target >= 0) {
      if (!draft.slug) e.slug = "Holatni tanlang.";
      if (!draft.title.trim()) e.title = "Ish sarlavhasini kiriting.";
    }
    if (target >= 1) {
      if (draft.description.trim().length < 10) e.description = "Voqeani kamida bir-ikki jumla bilan yozing.";
      if (draft.amount.trim() && !Number.isFinite(parseAmount(draft.amount))) e.amount = "Summani to‘g‘ri kiriting (masalan, 150 000).";
      if (draft.purchaseDate && Number.isNaN(Date.parse(draft.purchaseDate))) e.purchaseDate = "Sanani to‘g‘ri kiriting.";
      const optional = extraFields.map((f) => ({ ...f, required: false }));
      for (const [k, v] of Object.entries(validateForm(optional, draft.extra))) e[`extra.${k}`] = v;
    }
    return e;
  }

  function next() {
    const e = validate(step);
    setErrors(e);
    if (Object.keys(e).length === 0) setStep((s) => Math.min(3, s + 1));
  }

  async function addFiles(list: File[]) {
    setFileError("");
    const accepted: PendingFile[] = [];
    for (const f of list) {
      const err = await validateFile(f);
      if (err) {
        setFileError(`${f.name}: ${err}`);
        continue;
      }
      accepted.push({ id: newId("pf"), file: f, source: "", date: "", note: "" });
    }
    setFiles((p) => [...p, ...accepted]);
  }

  const patchFile = (id: string, patch: Partial<PendingFile>) => setFiles((p) => p.map((x) => (x.id === id ? { ...x, ...patch } : x)));

  async function save(asDraft: boolean) {
    const e = asDraft ? {} : validate(1);
    if (!asDraft && Object.keys(e).length > 0) {
      setErrors(e);
      setStep(e.slug || e.title ? 0 : 1);
      return;
    }
    if (!asDraft && !confirmed) return setSaveError("Saqlashdan oldin ma’lumotlar to‘g‘riligini tasdiqlang.");
    setBusy(true);
    setSaveError("");
    try {
      const amount = parseAmount(draft.amount);
      const events = buildEvents(extraFields, draft.extra);
      if (draft.purchaseDate) events.push({ id: newId("ev"), date: draft.purchaseDate, title: "Xarid yoki voqea sanasi", description: "", attachmentIds: [], sourceType: "user" });
      events.sort((a, b) => a.date.localeCompare(b.date));
      const record = await createCase({
        ownerRole: draft.role,
        scenario,
        title: draft.title,
        status: asDraft ? "draft" : "collecting",
        description: draft.description,
        amount: Number.isFinite(amount) ? amount : undefined,
        purchaseDate: draft.purchaseDate || undefined,
        sellerName: draft.sellerName || undefined,
        sellerContact: draft.sellerContact || undefined,
        facts: buildFacts(extraFields, draft.extra),
        events,
        consent: confirmed,
      });
      for (const f of files) await addAttachment(record.id, f.file, { sourceDescription: f.source, fileDate: f.date, note: f.note });
      setSaved(true);
      window.localStorage.removeItem(STORAGE_KEY);
      toast(asDraft ? "Qoralama shu qurilmada saqlandi." : "Ish shu qurilmada saqlandi.");
      router.push(`/dalillar/${record.id}`);
    } catch (err) {
      setSaveError(storageMessage(err));
      setBusy(false);
    }
  }

  function discard() {
    window.localStorage.removeItem(STORAGE_KEY);
    setDraft({ ...EMPTY, slug: preselect });
    setFiles([]);
    setStep(0);
    setErrors({});
    setConfirmed(false);
  }

  const summary: [string, string][] = [
    ["Rol", ROLE_LABEL[draft.role]],
    ["Holat", scenario?.titleUz ?? "Tanlanmagan"],
    ["Sarlavha", draft.title || "—"],
    ["Voqea bayoni", draft.description || "—"],
    ["Summa", Number.isFinite(parseAmount(draft.amount)) ? `${formatAmount(parseAmount(draft.amount))} UZS` : "—"],
    ["Sana", fmtDate(draft.purchaseDate)],
    [draft.role === "seller" ? "Xaridor" : "Sotuvchi", draft.sellerName || "—"],
    ["Aloqa", draft.sellerContact || "—"],
    ...buildFacts(extraFields, draft.extra).map((f) => [f.label, f.value] as [string, string]),
  ];

  return (
    <Container className="py-8 sm:py-10">
      <Breadcrumbs items={[{ label: "Dalillarim", href: "/dalillar" }, { label: "Yangi ish" }]} />
      <PageHeader title="Yangi ish" text="Kiritganlaringiz yozayotganingizda shu brauzerda avtomatik saqlanadi (fayllardan tashqari). Hech narsa serverga yuborilmaydi." />
      <div className="mt-6 rounded-2xl border border-line bg-surface p-4">
        <Stepper steps={STEPS} current={step} />
      </div>

      <Card className="mt-5" data-testid={`wizard-step-${step}`}>
        {step === 0 && (
          <div className="space-y-5">
            <h2 className="text-lg font-bold">1. Vaziyat</h2>
            <div>
              <p className="mb-1.5 text-sm font-semibold">Siz kimsiz?</p>
              <div className="grid gap-2 sm:grid-cols-3" role="radiogroup" aria-label="Rolingiz">
                {(Object.keys(ROLE_LABEL) as OwnerRole[]).map((r) => (
                  <button
                    key={r}
                    type="button"
                    role="radio"
                    aria-checked={draft.role === r}
                    data-testid={`role-${r}`}
                    onClick={() => set("role", r)}
                    className={`min-h-11 rounded-xl border px-3 text-sm font-semibold transition-colors ${draft.role === r ? "border-primary bg-tint text-primary-dark" : "border-line bg-surface hover:border-primary-soft"}`}
                  >
                    {r === "buyer" ? "Xaridorman" : r === "seller" ? "Sotuvchiman" : "Boshqa"}
                  </button>
                ))}
              </div>
            </div>
            <Select label="Qaysi holat?" value={draft.slug} onChange={(e) => set("slug", e.target.value)} error={errors.slug} required data-testid="wizard-scenario">
              <option value="">Holatni tanlang…</option>
              {scenarios.map((s) => (
                <option key={s.id} value={s.slug}>
                  {s.titleUz}
                </option>
              ))}
            </Select>
            <Input label="Ish sarlavhasi" value={draft.title} onChange={(e) => set("title", e.target.value)} error={errors.title} maxLength={160} required placeholder="Masalan: Telefon g‘ilofi kelmadi" data-testid="wizard-title" />
          </div>
        )}

        {step === 1 && (
          <div className="space-y-5">
            <h2 className="text-lg font-bold">2. Faktlar</h2>
            <Callout tone="neutral">Faqat o‘zingiz bilgan va tasdiqlay oladigan narsalarni yozing. Taxminlarni fakt sifatida kiritmang.</Callout>
            <Textarea label="Voqea bayoni" rows={5} value={draft.description} onChange={(e) => set("description", e.target.value)} error={errors.description} maxLength={5000} required placeholder="Nima bo‘ldi, qachon va qanday tartibda?" data-testid="wizard-description" />
            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="Summa (UZS, ixtiyoriy)" inputMode="decimal" value={draft.amount} onChange={(e) => set("amount", e.target.value)} error={errors.amount} placeholder="150 000" data-testid="wizard-amount" />
              <Input label="Xarid yoki voqea sanasi" type="date" value={draft.purchaseDate} onChange={(e) => set("purchaseDate", e.target.value)} error={errors.purchaseDate} data-testid="wizard-date" />
              <Input label={draft.role === "seller" ? "Xaridor nomi (ixtiyoriy)" : "Sotuvchi nomi (ixtiyoriy)"} value={draft.sellerName} onChange={(e) => set("sellerName", e.target.value)} maxLength={160} data-testid="wizard-seller" />
              <Input label="Aloqa yo‘li (ixtiyoriy)" value={draft.sellerContact} onChange={(e) => set("sellerContact", e.target.value)} maxLength={160} placeholder="Akkaunt, kanal yoki sayt" />
            </div>
            {extraFields.length > 0 && (
              <fieldset className="rounded-2xl border border-line p-4">
                <legend className="px-1 text-sm font-bold">«{scenario?.titleUz}» holatiga xos savollar (ixtiyoriy)</legend>
                <div className="grid gap-4 sm:grid-cols-2">
                  {extraFields.map((f) => {
                    const value = draft.extra[f.key] ?? "";
                    const onChange = (v: string) => set("extra", { ...draft.extra, [f.key]: v });
                    const common = { label: f.label, error: errors[`extra.${f.key}`], helper: f.helper };
                    if (f.type === "textarea")
                      return (
                        <div key={f.key} className="sm:col-span-2">
                          <Textarea {...common} rows={3} value={value} onChange={(e) => onChange(e.target.value)} maxLength={5000} />
                        </div>
                      );
                    if (f.type === "select")
                      return (
                        <Select key={f.key} {...common} value={value} onChange={(e) => onChange(e.target.value)}>
                          <option value="">Tanlang…</option>
                          {f.options?.map((o) => (
                            <option key={o}>{o}</option>
                          ))}
                        </Select>
                      );
                    return <Input key={f.key} {...common} type={f.type === "date" ? "date" : "text"} value={value} onChange={(e) => onChange(e.target.value)} maxLength={f.urlCheck ? 2000 : 200} placeholder={f.placeholder} />;
                  })}
                </div>
              </fieldset>
            )}
          </div>
        )}

        {step === 2 && (
          <div className="space-y-5">
            <h2 className="text-lg font-bold">3. Dalillar</h2>
            <FileDrop label="Fayllarni tanlang yoki shu yerga tashlang" hint={`PNG, JPG, WebP yoki PDF · har biri eng ko‘pi ${MAX_FILE_LABEL}`} accept="image/png,image/jpeg,image/webp,application/pdf" multiple onFiles={addFiles} testId="wizard-files" />
            {fileError && (
              <p role="alert" className="text-sm font-medium text-danger" data-testid="file-error">
                {fileError}
              </p>
            )}
            {files.length === 0 ? (
              <Callout tone="warning" title="Hali dalil qo‘shilmagan">
                Dalilsiz ham saqlashingiz mumkin, lekin tekshiruv ro‘yxatida ular «yetishmaydi» deb ko‘rsatiladi.
              </Callout>
            ) : (
              <ul className="grid gap-3 xl:grid-cols-2">
                {files.map((f) => (
                  <li key={f.id} className="min-w-0 space-y-2 rounded-2xl border border-line bg-bg/40 p-2.5" data-testid="pending-file">
                    <FileRow
                      blob={f.file}
                      name={f.file.name}
                      mime={f.file.type}
                      bytes={f.file.size}
                      actions={
                        <button type="button" onClick={() => setFiles((p) => p.filter((x) => x.id !== f.id))} className="inline-flex min-h-9 items-center gap-1 rounded-lg px-2 text-xs font-semibold text-danger hover:bg-danger-bg" data-testid="pending-remove">
                          <Trash2 className="size-3.5" aria-hidden /> Olib tashlash
                        </button>
                      }
                    />
                    <div className="grid gap-2 sm:grid-cols-3">
                      <Input label="Manbasi" value={f.source} onChange={(e) => patchFile(f.id, { source: e.target.value })} maxLength={200} placeholder="Masalan: Telegram" />
                      <Input label="Sanasi" type="date" value={f.date} onChange={(e) => patchFile(f.id, { date: e.target.value })} />
                      <Input label="Izoh" value={f.note} onChange={(e) => patchFile(f.id, { note: e.target.value })} maxLength={300} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
            <p className="text-[13px] text-muted">Shaxsiy ma’lumotlarni ulashishdan oldin ruxsat va maxfiylikni tekshiring. Asl fayllar o‘zgartirilmaydi.</p>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-5">
            <h2 className="text-lg font-bold">4. Tasdiqlash</h2>
            <dl className="divide-y divide-line rounded-xl border border-line text-sm" data-testid="wizard-summary">
              {summary.map(([k, v]) => (
                <div key={k} className="grid gap-0.5 px-3.5 py-2 sm:grid-cols-[200px_1fr] sm:gap-3">
                  <dt className="text-muted">{k}</dt>
                  <dd className="font-medium break-words whitespace-pre-wrap">{v}</dd>
                </div>
              ))}
              <div className="grid gap-0.5 px-3.5 py-2 sm:grid-cols-[200px_1fr] sm:gap-3">
                <dt className="text-muted">Dalil fayllari</dt>
                <dd className="font-medium">{files.length === 0 ? "Yo‘q" : files.map((f) => f.file.name).join(", ")}</dd>
              </div>
            </dl>
            <Checkbox checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} data-testid="wizard-confirm" label="Bu ma’lumotlarni o‘zim kiritdim. Noto‘g‘ri faktlarni keyin to‘g‘rilay olishimni bilaman." />
            {saveError && (
              <Callout tone="danger" role="alert">
                <span data-testid="wizard-error">{saveError}</span>
              </Callout>
            )}
          </div>
        )}
      </Card>

      {Object.keys(errors).length > 0 && step < 2 && (
        <p role="alert" className="mt-3 text-sm font-medium text-danger" data-testid="wizard-errors">
          Davom etish uchun belgilangan maydonlarni to‘g‘rilang.
        </p>
      )}

      <div className="sticky bottom-0 z-10 -mx-4 mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-line bg-bg/95 px-4 py-3 backdrop-blur sm:static sm:mx-0 sm:border-0 sm:bg-transparent sm:px-0">
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0} data-testid="wizard-back">
            <ArrowLeft className="size-4" aria-hidden /> Orqaga
          </Button>
          <Button variant="ghost" onClick={discard} data-testid="wizard-discard">
            Tozalash
          </Button>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => save(true)} loading={busy} disabled={!draft.title.trim()} data-testid="wizard-save-draft">
            <Save className="size-4" aria-hidden /> Qoralama
          </Button>
          {step < 3 ? (
            <Button onClick={next} data-testid="wizard-next">
              Keyingi <ArrowRight className="size-4" aria-hidden />
            </Button>
          ) : (
            <Button onClick={() => save(false)} loading={busy} data-testid="wizard-save">
              Saqlash
            </Button>
          )}
        </div>
      </div>
    </Container>
  );
}

export function CaseWizard({ preselect = "" }: { preselect?: string }) {
  const hydrated = useHydrated();
  if (!hydrated) {
    // Balandlik ekrandan katta: kontent kelganda pastdagi (footer) siljishi ko'rinmaydi (CLS).
    return (
      <Container className="min-h-[110vh] py-10">
        <Skeleton className="h-[640px]" />
      </Container>
    );
  }
  return <WizardInner preselect={preselect} />;
}
