"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { ArrowLeft, ArrowRight, CircleAlert, CircleCheck, ExternalLink, FileDown, FolderOpen, ImageIcon, Printer, Save, Sparkles } from "lucide-react";
import type { Attachment, CaseRecord, ComplaintDraft, ComplaintTemplate, ComplaintType } from "@/types/domain";
import { Button, ButtonLink, Callout, Card, Container, DemoBadge, EmptyState, PageHeader, Skeleton, cx } from "@/components/ui/basic";
import { Checkbox, Input, Select, Textarea } from "@/components/ui/form";
import { Stepper, useToast } from "@/components/ui/overlay";
import { StatusBadge } from "@/components/cases/shared";
import { db, storageMessage } from "@/lib/db/db";
import { useAttachments, useCases, useSources, useTemplates } from "@/lib/db/hooks";
import { logAudit } from "@/lib/db/repo";
import { type TemplateValues, placeholderLabel, renderTemplate } from "@/lib/export/template";
import { downloadBlob, fmtDate, todayIsoDate } from "@/lib/format";
import { formatAmount } from "@/lib/receipt/compare";
import { nowIso, sanitizeText } from "@/lib/security/sanitize";
import { isImageMime, toPdfImage } from "@/lib/image/thumb";
import { AiDraft } from "@/features/ai/AiDraft";

const STEPS = ["Faktlar", "Kimga va kimdan", "Qoralama", "Eksport"];
const TYPE_LABEL: Record<ComplaintType, string> = { shikoyat: "Shikoyat", refund: "Pulni qaytarish talabi", umumiy: "Tushuntirish xati" };
const RECIPIENT_HINTS = ["Sotuvchi / do‘kon ma’muriyati", "Savdo platformasi qo‘llab-quvvatlash xizmati", "O‘z bankim (nizoli to‘lov bo‘yicha)", "Yetkazib berish xizmati"];

function timelineText(c: CaseRecord): string {
  const events = [...c.events].sort((a, b) => a.date.localeCompare(b.date));
  return events.map((e) => `${fmtDate(e.date)} — ${e.title}${e.description ? `. ${e.description}` : ""}`).join("\n");
}

function evidenceText(attachments: Attachment[]): string {
  return attachments.map((a, i) => `${i + 1}. ${a.displaySafeName}${a.fileDate ? ` (sana: ${fmtDate(a.fileDate)})` : ""}${a.sourceDescription ? ` — ${a.sourceDescription}` : ""}`).join("\n");
}

/** Ekrandagi A4 ko'rinish: qog'oz nisbati 210:297, ichida aylantiriladi. Chop etishda oddiy matn bo'lib chiqadi. */
function A4Preview({ title, text, demo, className }: { title: string; text: string; demo?: boolean; className?: string }) {
  return (
    <div className={cx("rounded-2xl border border-line bg-bg p-3 print:border-0 print:bg-transparent print:p-0", className)} data-testid="complaint-a4">
      <p className="no-print mb-2 flex items-center justify-between gap-2 text-xs font-semibold text-muted">
        <span>A4 ko‘rinish</span>
        <span>{text ? `${text.length} belgi` : "bo‘sh"}</span>
      </p>
      <div className="relative mx-auto aspect-[210/297] w-full max-w-[440px] overflow-auto bg-white p-[7%] text-[#10162d] shadow-card ring-1 ring-black/5 print:aspect-auto print:max-w-none print:overflow-visible print:p-0 print:shadow-none print:ring-0">
        <p className="text-center text-[13px] font-bold print:text-[14pt]">{title}</p>
        <div className="print-area mt-3 text-[10.5px] leading-[1.5] break-words whitespace-pre-wrap print:text-[11pt]" data-testid="complaint-preview">
          {text || "Qoralama hali yaratilmagan. «Qoralama» bosqichida «Qoralamani yaratish» tugmasini bosing."}
        </div>
        {demo && (
          <span className="pointer-events-none absolute inset-0 grid -rotate-45 place-items-center text-6xl font-extrabold text-danger/10 select-none" aria-hidden>
            NAMUNA
          </span>
        )}
      </div>
    </div>
  );
}

interface EditorProps {
  record: CaseRecord;
  attachments: Attachment[];
  templates: ComplaintTemplate[];
  initial: ComplaintDraft | null;
}

function Editor({ record, attachments, templates, initial }: EditorProps) {
  const toast = useToast();
  const sources = useSources();
  const active = templates.filter((t) => t.status === "active");
  const [step, setStep] = useState(0);
  const [templateId, setTemplateId] = useState(initial?.templateId && templates.some((t) => t.id === initial.templateId) ? initial.templateId : (active[0]?.id ?? ""));
  const [recipient, setRecipient] = useState(initial?.recipient ?? "");
  const [senderName, setSenderName] = useState(initial?.senderName ?? "");
  const [senderContact, setSenderContact] = useState(initial?.senderContact ?? "");
  const [senderRegion, setSenderRegion] = useState(initial?.senderRegion ?? "");
  const [requestText, setRequestText] = useState(initial?.requestText ?? "");
  const [content, setContent] = useState(initial?.content ?? "");
  const [approved, setApproved] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [savedAt, setSavedAt] = useState(initial?.lastEditedAt ?? "");
  const [withAnnex, setWithAnnex] = useState(false);
  const [progress, setProgress] = useState("");
  const images = attachments.filter((a) => isImageMime(a.mimeType));
  const pdfFiles = attachments.length - images.length;

  const template = templates.find((t) => t.id === templateId);
  const values: TemplateValues = useMemo(
    () => ({
      senderName,
      senderContact,
      senderRegion,
      recipient,
      requestText,
      caseTitle: record.title,
      caseDescription: record.description,
      eventTimeline: timelineText(record),
      amount: record.amount !== undefined ? `${formatAmount(record.amount)} UZS` : "",
      evidenceList: evidenceText(attachments) || "Ilova qilinmagan",
      today: fmtDate(todayIsoDate()),
    }),
    [senderName, senderContact, senderRegion, recipient, requestText, record, attachments],
  );
  const rendered = template ? renderTemplate(template.body, values) : null;
  const requiredMissing = (template?.requiredFields ?? []).filter((k) => !(values[k as keyof TemplateValues] ?? "").trim());

  const missing: string[] = [];
  if (!record.description.trim()) missing.push("Voqea bayoni yozilmagan");
  if (record.events.length === 0) missing.push("Voqealar ketma-ketligi bo‘sh");
  if (attachments.length === 0) missing.push("Dalil fayllari biriktirilmagan");
  if (record.amount === undefined) missing.push("Summa ko‘rsatilmagan");
  const openChecklist = record.checklist.filter((c) => !c.done).length;
  if (openChecklist > 0) missing.push(`Checklistda ${openChecklist} ta band belgilanmagan`);

  function validateB(): boolean {
    const e: Record<string, string> = {};
    if (!templateId) e.templateId = "Shablonni tanlang.";
    if (!recipient.trim()) e.recipient = "Murojaat kimga yuborilishini yozing.";
    if (!senderName.trim()) e.senderName = "Ism-familiyangizni kiriting.";
    if (requestText.trim().length < 5) e.requestText = "Talabingizni o‘z so‘zlaringiz bilan yozing.";
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  function generate() {
    if (!rendered) return;
    setContent(rendered.text);
    setApproved(false);
    toast("Qoralama yaratildi. Matnni o‘qib chiqing va kerak bo‘lsa tahrirlang.", "info");
  }

  async function saveDraft(approve: boolean): Promise<boolean> {
    if (!template) return false;
    setBusy(true);
    try {
      const now = nowIso();
      const draft: ComplaintDraft = {
        id: `draft_${record.id}`,
        caseId: record.id,
        templateId,
        type: template.type,
        recipient: sanitizeText(recipient, 300),
        senderName: sanitizeText(senderName, 200),
        senderContact: sanitizeText(senderContact, 200),
        senderRegion: sanitizeText(senderRegion, 200),
        requestText: sanitizeText(requestText, 3000),
        content: sanitizeText(content, 20000),
        status: approve ? "approved" : "draft",
        lastEditedAt: now,
        userApprovedAt: approve ? now : undefined,
      };
      await db.drafts.put(draft);
      await logAudit("draft", "update", draft.id, approve ? "Murojaat qoralamasi tasdiqlandi" : "Murojaat qoralamasi saqlandi");
      setSavedAt(now);
      return true;
    } catch (e) {
      toast(storageMessage(e), "error");
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function downloadPdf() {
    if (!template || !content.trim()) return;
    if (!(await saveDraft(true))) return;
    setBusy(true);
    try {
      const { buildPdfInBrowser, complaintFileName } = await import("@/lib/export/pdf");
      const annexes = [];
      let skipped = 0;
      if (withAnnex) {
        for (let i = 0; i < images.length; i += 1) {
          setProgress(`Ilova rasmlari tayyorlanmoqda: ${i + 1} / ${images.length}`);
          const a = images[i];
          const img = await toPdfImage(a.blob);
          if (!img) {
            skipped += 1;
            continue;
          }
          const caption = [a.fileDate ? `Sana: ${fmtDate(a.fileDate)}` : "", a.sourceDescription ? `Manba: ${a.sourceDescription}` : "", a.note ?? ""].filter(Boolean).join(" · ");
          annexes.push({ title: `Ilova ${annexes.length + 1}: ${a.displaySafeName}`, caption: caption || undefined, ...img });
        }
      }
      setProgress("PDF sahifalari yaratilmoqda…");
      const blob = await buildPdfInBrowser(
        {
          title: TYPE_LABEL[template.type],
          body: content,
          watermark: record.isDemo ? "NAMUNA" : undefined,
          footer: "DalilBox yordamida tayyorlangan qoralama. Rasmiy organ hujjati emas.",
          annexes,
        },
        (done, total) => setProgress(`Ilova sahifalari: ${done} / ${total}`),
      );
      downloadBlob(blob, complaintFileName(todayIsoDate()));
      toast(skipped > 0 ? `PDF yuklab olindi. ${skipped} ta rasmni o‘qib bo‘lmadi va u qo‘shilmadi.` : "PDF yuklab olindi. Uni kimga yuborishni o‘zingiz hal qilasiz.", skipped > 0 ? "info" : undefined);
    } catch {
      toast("PDF yaratib bo‘lmadi. Sahifani yangilab, qayta urinib ko‘ring yoki «Chop etish»dan foydalaning.", "error");
    } finally {
      setBusy(false);
      setProgress("");
    }
  }

  const lex = sources.find((s) => s.id === "src-lex" && s.enabled);

  return (
    <>
      <div className="no-print mt-5 rounded-2xl border border-line bg-surface p-3 sm:p-4">
        <Stepper steps={STEPS} current={step} />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_400px] lg:items-start xl:grid-cols-[minmax(0,1fr)_440px]">
      <div className="min-w-0">
      {step === 0 && (
        <div className="no-print space-y-4" data-testid="complaint-step-0">
          <Card>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-bold">Faktlarni tekshiring</h2>
              <ButtonLink href={`/dalillar/${record.id}?tahrir=1`} variant="outline" size="sm">
                Ishni tahrirlash
              </ButtonLink>
            </div>
            <p className="mt-3 text-[15px] break-words whitespace-pre-wrap">{record.description || "Voqea bayoni kiritilmagan."}</p>
            <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-4">
              <div>
                <dt className="text-muted">Summa</dt>
                <dd className="font-semibold">{record.amount !== undefined ? `${formatAmount(record.amount)} UZS` : "—"}</dd>
              </div>
              <div>
                <dt className="text-muted">Sana</dt>
                <dd className="font-semibold">{fmtDate(record.purchaseDate)}</dd>
              </div>
              <div>
                <dt className="text-muted">Voqealar</dt>
                <dd className="font-semibold">{record.events.length} ta</dd>
              </div>
              <div>
                <dt className="text-muted">Dalil fayllari</dt>
                <dd className="font-semibold">{attachments.length} ta</dd>
              </div>
            </dl>
          </Card>
          {missing.length > 0 ? (
            <Callout tone="warning" title="Yetishmayotgan ma’lumotlar" role="status">
              <ul className="list-disc pl-4" data-testid="complaint-missing">
                {missing.map((m) => (
                  <li key={m}>{m}</li>
                ))}
              </ul>
              <p className="mt-1">Davom etishingiz mumkin, lekin to‘liq faktlar bilan murojaat kuchliroq bo‘ladi.</p>
            </Callout>
          ) : (
            <Callout tone="success" title="Asosiy ma’lumotlar to‘liq" />
          )}
          <Callout tone="neutral">Tizim huquqiy hukm chiqarmaydi va qonun moddalarini qo‘shmaydi. U faqat siz kiritgan faktlarni tartibli matnga joylaydi.</Callout>
        </div>
      )}

      {step === 1 && (
        <Card className="no-print" data-testid="complaint-step-1">
          <h2 className="text-lg font-bold">Kimga va kimdan</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Select label="Murojaat turi (shablon)" value={templateId} onChange={(e) => setTemplateId(e.target.value)} error={errors.templateId} required data-testid="complaint-template">
              {active.length === 0 && <option value="">Faol shablon yo‘q</option>}
              {active.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title}
                </option>
              ))}
            </Select>
            <div>
              <Input label="Kimga" value={recipient} onChange={(e) => setRecipient(e.target.value)} error={errors.recipient} list="recipient-hints" maxLength={300} required placeholder="Tashkilot yoki shaxs nomini o‘zingiz yozing" data-testid="complaint-recipient" />
              <datalist id="recipient-hints">
                {RECIPIENT_HINTS.map((r) => (
                  <option key={r} value={r} />
                ))}
              </datalist>
            </div>
            <Input label="Ism-familiyangiz" value={senderName} onChange={(e) => setSenderName(e.target.value)} error={errors.senderName} maxLength={200} required autoComplete="name" data-testid="complaint-sender" />
            <Input label="Aloqa ma’lumoti (ixtiyoriy)" value={senderContact} onChange={(e) => setSenderContact(e.target.value)} maxLength={200} placeholder="Telefon yoki e-mail" />
            <Input label="Hudud (ixtiyoriy)" value={senderRegion} onChange={(e) => setSenderRegion(e.target.value)} maxLength={200} placeholder="Viloyat, shahar" />
            <div className="sm:col-span-2">
              <Textarea label="Talabingiz" rows={4} value={requestText} onChange={(e) => setRequestText(e.target.value)} error={errors.requestText} maxLength={3000} required placeholder="Masalan: to‘langan 150 000 so‘mni qaytarib berishingizni so‘rayman." data-testid="complaint-request" />
            </div>
          </div>
          <p className="mt-3 text-[13px] text-muted">Tashkilotlar ro‘yxati berilmaydi: qaysi tashkilotga murojaat qilishni o‘zingiz aniqlaysiz. Shaxsiy ma’lumotlaringiz faqat shu qurilmada saqlanadi.</p>
        </Card>
      )}

      {step === 2 && (
        <div className="no-print space-y-4" data-testid="complaint-step-2">
          <Card className="no-print">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-bold">Qoralama matni</h2>
              <Button variant="secondary" size="sm" onClick={generate} data-testid="complaint-generate">
                <Sparkles className="size-4" aria-hidden /> {content ? "Shablondan qayta yaratish" : "Qoralamani yaratish"}
              </Button>
            </div>
            {rendered && rendered.unknown.length > 0 && (
              <Callout tone="warning" className="mt-3" title="Shablonda noma’lum o‘rinbosar bor">
                {rendered.unknown.map((u) => `{{${u}}}`).join(", ")} — bular almashtirilmaydi. Admin demoda shablonni to‘g‘rilang.
              </Callout>
            )}
            {requiredMissing.length > 0 && (
              <Callout tone="warning" className="mt-3" title="Shablon uchun kerakli ma’lumot yetishmayapti">
                <span data-testid="complaint-required-missing">{requiredMissing.map(placeholderLabel).join(", ")}</span>
              </Callout>
            )}
            <div className="mt-3">
              <Textarea label="Matnni o‘zingiz tahrirlang" rows={14} value={content} onChange={(e) => { setContent(e.target.value); setApproved(false); }} maxLength={20000} className="font-mono text-[14px]" placeholder="Avval «Qoralamani yaratish» tugmasini bosing." data-testid="complaint-content" />
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <Button variant="outline" onClick={async () => (await saveDraft(false)) && toast("Qoralama shu qurilmada saqlandi.")} loading={busy} disabled={!content.trim()} data-testid="complaint-save">
                <Save className="size-4" aria-hidden /> Qoralamani saqlash
              </Button>
              {savedAt && <span className="text-xs text-muted">Oxirgi saqlash: {fmtDate(savedAt.slice(0, 10))}</span>}
            </div>
          </Card>
          {template && (
            <AiDraft
              record={record}
              attachments={attachments}
              type={template.type}
              recipient={recipient}
              senderName={senderName}
              senderContact={senderContact}
              senderRegion={senderRegion}
              requestText={requestText}
              onDraft={(t) => {
                setContent(t.slice(0, 20000));
                setApproved(false);
                toast("AI qoralamasi muharrirga qo‘yildi. Uni diqqat bilan o‘qib, tahrirlang.", "info");
              }}
            />
          )}
        </div>
      )}

      {step === 3 && (
        <div className="no-print space-y-4" data-testid="complaint-step-3">
          <Card className="no-print">
            <h2 className="text-lg font-bold">Tasdiqlash va eksport</h2>
            <div className="mt-3 rounded-xl border border-line p-3">
              <Checkbox checked={withAnnex} onChange={(e) => setWithAnnex(e.target.checked)} disabled={images.length === 0} data-testid="complaint-annex" label={`Ilova rasmlarini PDF oxiriga qo‘shish (${images.length} ta rasm)`} />
              <p className="mt-1 flex items-start gap-1.5 pl-7 text-xs text-muted">
                <ImageIcon className="mt-0.5 size-3.5 shrink-0" aria-hidden />
                <span>
                  Har bir rasm alohida A4 sahifada, kesilmasdan sahifaga sig‘diriladi. Asl fayl o‘zgarmaydi.
                  {pdfFiles > 0 && ` PDF ilovalar (${pdfFiles} ta) qo‘shilmaydi — ularni alohida biriktiring.`}
                  {images.length === 0 && " Bu ishda rasm dalillari yo‘q."}
                </span>
              </p>
            </div>
            <Checkbox className="mt-3" checked={approved} onChange={(e) => setApproved(e.target.checked)} data-testid="complaint-approve" label="Matnni o‘qib chiqdim. Undagi faktlar mening so‘zlarim va ularning to‘g‘riligiga o‘zim javob beraman." />
            <div className="mt-3 flex flex-wrap gap-2">
              <Button onClick={downloadPdf} disabled={!approved || !content.trim()} loading={busy} data-testid="complaint-pdf">
                <FileDown className="size-4" aria-hidden /> PDF yuklab olish
              </Button>
              <Button variant="outline" onClick={() => window.print()} disabled={!approved || !content.trim()} data-testid="complaint-print">
                <Printer className="size-4" aria-hidden /> Chop etish
              </Button>
            </div>
            {progress && (
              <p className="mt-3 text-sm font-medium text-primary" role="status" data-testid="complaint-progress">
                {progress}
              </p>
            )}
            {!content.trim() && (
              <p className="mt-3 flex items-center gap-2 text-sm font-medium text-danger" role="alert">
                <CircleAlert className="size-4" aria-hidden /> Avval «Qoralama» bosqichida matn yarating.
              </p>
            )}
            {record.isDemo && (
              <p className="mt-3 flex items-center gap-2 text-sm">
                <DemoBadge /> PDF ustiga «NAMUNA» belgisi qo‘yiladi.
              </p>
            )}
          </Card>
          <Callout tone="neutral" title="Keyingi qadam sizda" className="no-print">
            DalilBox murojaatni hech kimga yubormaydi va imzo qo‘ymaydi. PDF ni chop eting, imzolang va tegishli tashkilotga o‘zingiz topshiring.
            {lex && (
              <a href={lex.url} target="_blank" rel="noopener noreferrer" className="mt-1 flex items-center gap-1 font-semibold text-primary hover:underline">
                Qonun matnlari: {lex.publisher} ({lex.status === "reviewed" ? "ko‘rib chiqilgan manba" : "manba tekshirilsin"}) <ExternalLink className="size-3.5" aria-hidden />
              </a>
            )}
          </Callout>
        </div>
      )}

      <div className="no-print mt-4 flex flex-wrap justify-between gap-2">
        <Button variant="outline" onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0} data-testid="complaint-back">
          <ArrowLeft className="size-4" aria-hidden /> Orqaga
        </Button>
        {step < 3 && (
          <Button
            data-testid="complaint-next"
            onClick={() => {
              if (step === 1 && !validateB()) return;
              if (step === 2 && !content.trim()) return toast("Avval qoralamani yarating.", "error");
              setStep((s) => s + 1);
            }}
          >
            Keyingi <ArrowRight className="size-4" aria-hidden />
          </Button>
        )}
      </div>
      </div>
      <A4Preview title={template ? TYPE_LABEL[template.type] : "Murojaat"} text={content} demo={record.isDemo} className={cx("lg:sticky lg:top-20", step < 2 && "hidden lg:block")} />
      </div>
    </>
  );
}

function CaseEditor({ record }: { record: CaseRecord }) {
  const templates = useTemplates();
  const attachments = useAttachments(record.id);
  const draft = useLiveQuery(async () => (await db.drafts.get(`draft_${record.id}`).catch(() => undefined)) ?? null, [record.id]);
  const [frozen, setFrozen] = useState<{ id: string; draft: ComplaintDraft | null } | null>(null);
  // Qoralama birinchi marta yuklanganda uni "muzlatib" olamiz: keyingi saqlashlar formani qayta boshlamasligi kerak.
  if (draft !== undefined && frozen?.id !== record.id) setFrozen({ id: record.id, draft });
  if (!frozen || frozen.id !== record.id) return <Skeleton className="mt-6 h-64" />;
  return <Editor key={record.id} record={record} attachments={attachments} templates={templates} initial={frozen.draft} />;
}

export function ComplaintBuilder({ initialCase = "" }: { initialCase?: string }) {
  const cases = useCases();
  const [selectedId, setSelectedId] = useState(initialCase);
  const list = Array.isArray(cases) ? cases : [];
  const record = list.find((c) => c.id === selectedId);

  return (
    <Container className="py-6 sm:py-8">
      <div className="no-print">
        <PageHeader eyebrow="Hujjat qoralamasi" title="Dalillardan tartibli murojaatgacha" text="Ishni tanlang, faktlarni tekshiring, matnni o‘zingiz tahrirlang va PDF ko‘rinishida yuklab oling. Murojaat avtomatik yuborilmaydi." />
        {cases === undefined ? (
          <Skeleton className="mt-6 h-40 min-h-[70vh]" />
        ) : list.length === 0 ? (
          <div className="mt-6" data-testid="complaint-empty">
            <EmptyState icon={<FolderOpen className="size-6" aria-hidden />} title="Murojaat uchun avval ish kerak" text="Hali birorta ish saqlanmagan. Voqea va dalillarni kiriting — murojaat shular asosida tuziladi." action={<ButtonLink href="/dalillar/yangi">Yangi ish yaratish</ButtonLink>} />
          </div>
        ) : (
          <Card className="mt-6">
            <div className="grid gap-4 sm:grid-cols-[1fr_auto] sm:items-end">
              <Select label="Qaysi ish bo‘yicha murojaat tayyorlaysiz?" value={record ? selectedId : ""} onChange={(e) => {
                  setSelectedId(e.target.value);
                  window.history.replaceState(null, "", e.target.value ? `/murojaat?case=${e.target.value}` : "/murojaat");
                }} data-testid="complaint-case">
                <option value="">Ishni tanlang…</option>
                {list.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </Select>
              <ButtonLink href="/dalillar/yangi" variant="outline">
                Yangi ish
              </ButtonLink>
            </div>
            {record && (
              <div className="mt-4 flex flex-wrap items-center gap-2 rounded-xl bg-bg px-3 py-2.5 text-sm" data-testid="complaint-active-case">
                <CircleCheck className="size-4 text-success" aria-hidden />
                <span className="font-semibold break-words">{record.title}</span>
                <StatusBadge status={record.status} />
                {record.isDemo && <DemoBadge />}
                <Link href={`/dalillar/${record.id}`} className="ml-auto font-semibold text-primary hover:underline">
                  Ishni ochish
                </Link>
              </div>
            )}
            {selectedId && !record && (
              <Callout tone="warning" className="mt-4" role="alert">
                Ish topilmadi. Ehtimol, bu boshqa qurilmada saqlangan.
              </Callout>
            )}
          </Card>
        )}
      </div>
      {record && <CaseEditor key={record.id} record={record} />}
    </Container>
  );
}
