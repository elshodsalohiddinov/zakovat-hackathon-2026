"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { CircleCheck, CircleX, Download, FileUp, FlaskConical, Play, Plus, Save, Trash2 } from "lucide-react";
import type { AuditEntry, Feedback, LabTest, ResultState } from "@/types/domain";
import { Badge, Button, ButtonLink, Callout, Card, DemoBadge, EmptyState, Skeleton } from "@/components/ui/basic";
import { Input, Select, Switch, Textarea } from "@/components/ui/form";
import { ConfirmDialog, useToast } from "@/components/ui/overlay";
import { AdminHeader, ResetButton } from "@/components/admin/EntityCrud";
import { ThemeSwitcher } from "@/components/ui/ThemeSwitcher";
import { ImportDialog, downloadBackup } from "@/components/cases/shared";
import { ResultView } from "@/features/checks/ResultView";
import { SCHEMA_VERSION, checkStorage, db, storageMessage } from "@/lib/db/db";
import { useRules, useScenarios, useSetting, useSources } from "@/lib/db/hooks";
import { type CatalogPart, logAudit, removeDemo, resetCatalog, resetEverything, seedDemo, setSetting, wipeUserData } from "@/lib/db/repo";
import { downloadBlob, fmtBytes, fmtDateTime, todayIsoDate } from "@/lib/format";
import { ENGINE_VERSION } from "@/lib/rules/engine";
import { toCsv } from "@/lib/export/csv";
import { GeminiAdmin } from "@/features/ai/GeminiAdmin";
import { fetchReputationStatus, type ReputationStatus } from "@/lib/scan/provider-client";
import { AiMessage } from "@/features/ai/AiMessage";
import { type LabOutcome, runAnalysis, runLabTest } from "@/lib/rules/lab";
import { newId, sanitizeText } from "@/lib/security/sanitize";

export const APP_VERSION = "0.1.0";

function useStorageOk(): boolean | undefined {
  const [ok, setOk] = useState<boolean>();
  useEffect(() => {
    let alive = true;
    void checkStorage().then((v) => alive && setOk(v));
    return () => {
      alive = false;
    };
  }, []);
  return ok;
}

function Flag({ ok, yes, no }: { ok: boolean | undefined; yes: string; no: string }) {
  if (ok === undefined) return <Badge>Tekshirilmoqda…</Badge>;
  return ok ? (
    <Badge tone="success" icon={<CircleCheck className="size-3.5" aria-hidden />}>
      {yes}
    </Badge>
  ) : (
    <Badge tone="danger" icon={<CircleX className="size-3.5" aria-hidden />}>
      {no}
    </Badge>
  );
}

/* ---------------- Dashboard ---------------- */

export function AdminDashboard() {
  const storageOk = useStorageOk();
  const data = useLiveQuery(async () => {
    const [cases, scenarios, rules, drafts, audit] = await Promise.all([db.cases.toArray(), db.scenarios.toArray(), db.rules.toArray(), db.drafts.count(), db.audit.orderBy("timestamp").reverse().limit(8).toArray()]);
    return { cases, scenarios, rules, drafts, audit };
  }, []);

  const days = useMemo(() => {
    const out: { key: string; label: string; count: number }[] = [];
    const now = new Date();
    for (let i = 6; i >= 0; i -= 1) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      out.push({ key, label: `${String(d.getDate()).padStart(2, "0")}.${String(d.getMonth() + 1).padStart(2, "0")}`, count: 0 });
    }
    for (const c of data?.cases ?? []) {
      const d = new Date(c.createdAt);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      const slot = out.find((x) => x.key === key);
      if (slot) slot.count += 1;
    }
    return out;
  }, [data]);
  const max = Math.max(1, ...days.map((d) => d.count));
  const hasChart = days.some((d) => d.count > 0);

  const kpis = data
    ? [
        { label: "Lokal ishlar", value: data.cases.length, href: "/dalillar" },
        { label: "Faol holatlar", value: data.scenarios.filter((s) => s.status === "active").length, href: "/admin/holatlar" },
        { label: "Yoqilgan qoidalar", value: data.rules.filter((r) => r.enabled).length, href: "/admin/qoidalar" },
        { label: "Murojaat qoralamalari", value: data.drafts, href: "/murojaat" },
      ]
    : [];

  return (
    <>
      <AdminHeader title="Boshqaruv paneli" text="Barcha raqamlar faqat shu brauzerdagi ma’lumotdan olinadi. Saytning umumiy foydalanuvchilari soni bu yerda yo‘q — chunki server yo‘q." />
      {!data ? (
        <Skeleton className="h-28" />
      ) : (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4" data-testid="kpi-cards">
          {kpis.map((k) => (
            <Link key={k.label} href={k.href} className="card-pad rounded-2xl border border-line bg-surface shadow-card transition hover:border-primary-soft" data-testid="kpi">
              <p className="text-sm text-muted">{k.label}</p>
              <p className="mt-1 text-3xl font-extrabold tracking-tight" data-testid={`kpi-${k.label}`}>
                {k.value}
              </p>
            </Link>
          ))}
        </div>
      )}

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <h2 className="text-[15px] font-bold">Oxirgi 7 kunda yaratilgan ishlar (shu brauzerda)</h2>
          {hasChart ? (
            <div className="mt-3 flex h-36 items-end gap-2" role="img" aria-label={`Oxirgi 7 kun: ${days.map((d) => `${d.label} — ${d.count} ta`).join(", ")}`} data-testid="chart">
              {days.map((d) => (
                <div key={d.key} className="flex flex-1 flex-col items-center gap-1">
                  <span className="text-xs font-semibold">{d.count}</span>
                  <div className="w-full rounded-t-lg bg-gradient-to-t from-primary to-primary-soft" style={{ height: `${Math.max(4, (d.count / max) * 110)}px`, opacity: d.count ? 1 : 0.25 }} />
                  <span className="text-[11px] text-muted">{d.label}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="mt-3 flex items-center gap-3 rounded-xl bg-bg px-3 py-3 text-sm text-muted" data-testid="chart-empty">
              <span className="flex h-10 shrink-0 items-end gap-1" aria-hidden>
                {[3, 6, 4, 8, 5].map((h, i) => (
                  <span key={i} className="w-1.5 rounded-t bg-line" style={{ height: `${h * 4}px` }} />
                ))}
              </span>
              Hozir statistika uchun ma’lumot yo‘q. Ish yaratilgach, bu yerda ustunlar paydo bo‘ladi.
            </div>
          )}
        </Card>
        <Card>
          <h2 className="text-[15px] font-bold">Tizim holati</h2>
          <ul className="mt-2.5 divide-y divide-line text-sm" data-testid="system-status">
            <li className="flex min-h-10 items-center justify-between gap-2">
              Lokal xotira (IndexedDB) <Flag ok={storageOk} yes="Ishlayapti" no="Xato" />
            </li>
            <li className="flex min-h-10 items-center justify-between gap-2">
              QR o‘quvchi <Badge tone="success">Brauzerda</Badge>
            </li>
            <li className="flex min-h-10 items-center justify-between gap-2">
              PDF generatori <Badge tone="success">Brauzerda</Badge>
            </li>
            <li className="flex min-h-10 items-center justify-between gap-2">
              Qoidalar dvigateli <Badge tone="success">v{ENGINE_VERSION}</Badge>
            </li>
          </ul>
          <p className="mt-2 text-xs text-muted" data-testid="system-not-connected">
            Bank va davlat API — <b>ulanmagan</b>. Admin panel server sessiyasi bilan himoyalangan. Gemini AI — ixtiyoriy, faqat rozilik va tugma bosilganda (holati «Integratsiyalar»da).
          </p>
          <Link href="/admin/integratsiyalar" className="mt-3 inline-flex min-h-9 items-center text-sm font-semibold text-primary hover:underline">
            Integratsiyalar holati
          </Link>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card>
          <h2 className="font-bold">Tezkor amallar</h2>
          <div className="mt-3 grid gap-2">
            <ButtonLink href="/admin/holatlar?new=1" variant="outline" data-testid="quick-scenario">
              <Plus className="size-4" aria-hidden /> Holat qo‘shish
            </ButtonLink>
            <ButtonLink href="/admin/qoidalar?new=1" variant="outline" data-testid="quick-rule">
              <Plus className="size-4" aria-hidden /> Xavf qoidasi qo‘shish
            </ButtonLink>
            <ButtonLink href="/admin/test-lab" variant="outline">
              <FlaskConical className="size-4" aria-hidden /> Xabarni sinash
            </ButtonLink>
            <ButtonLink href="/admin/manbalar?new=1" variant="outline">
              <Plus className="size-4" aria-hidden /> Manba qo‘shish
            </ButtonLink>
          </div>
        </Card>
        <Card>
          <h2 className="font-bold">So‘nggi o‘zgarishlar</h2>
          {!data || data.audit.length === 0 ? (
            <p className="mt-3 text-sm text-muted" data-testid="activity-empty">
              Hali o‘zgarish qayd etilmagan.
            </p>
          ) : (
            <ul className="mt-3 space-y-2 text-sm" data-testid="activity">
              {data.audit.map((a) => (
                <li key={a.id} className="border-b border-line pb-2 last:border-0">
                  <p className="break-words">{a.summary}</p>
                  <p className="text-xs text-muted">
                    {fmtDateTime(a.timestamp)} · {a.category}
                  </p>
                </li>
              ))}
            </ul>
          )}
          <Link href="/admin/audit" className="mt-2 inline-flex min-h-9 items-center text-sm font-semibold text-primary hover:underline">
            To‘liq tarix
          </Link>
        </Card>
        <Card>
          <details className="group" data-testid="demo-plan">
            <summary className="flex min-h-10 cursor-pointer list-none items-center justify-between gap-2">
              <h2 className="text-[15px] font-bold">3 daqiqalik namoyish rejasi</h2>
              <span className="text-sm font-semibold text-primary group-open:hidden">Ochish</span>
              <span className="hidden text-sm font-semibold text-primary group-open:inline">Yopish</span>
            </summary>
            <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-sm text-ink/90">
              <li>Sotuvchi: chek ma’lumoti → bank tekshirilmagan → ogohlantirish → ishga saqlash → PDF.</li>
              <li>Xaridor: «Mahsulot kelmadi» → voqealar ketma-ketligi → dalil → murojaat.</li>
              <li>QR yoki xabar → belgilar; adminda qoidani o‘chirib, natija o‘zgarishini ko‘rsatish.</li>
            </ol>
            <p className="mt-2 text-xs text-muted">Namoyishda haqiqiy shaxsiy ma’lumot ishlatmang. «Sozlamalar»da NAMUNA ma’lumotlarni yuklang.</p>
          </details>
        </Card>
      </div>
    </>
  );
}

/* ---------------- Test laboratoriyasi ---------------- */

const KIND_LABEL: Record<LabTest["kind"], string> = { message: "Xabar", url: "Havola", qrtext: "QR ichidagi matn", receipt: "Chek solishtiruvi (JSON)" };
const STATE_LABEL: Record<ResultState, string> = { findings: "Belgilar bor", "no-findings": "Belgi topilmadi", insufficient: "Ma’lumot yetarli emas" };

export function TestLab() {
  const toast = useToast();
  const rules = useRules();
  const scenarios = useScenarios();
  const sources = useSources();
  const tests = useLiveQuery(() => db.labTests.toArray(), []);
  const [kind, setKind] = useState<LabTest["kind"]>("message");
  const [scenarioId, setScenarioId] = useState("");
  const [input, setInput] = useState("");
  const [sampleId, setSampleId] = useState("");
  const [ran, setRan] = useState<{ at: number; kind: LabTest["kind"]; input: string; scenarioId: string } | null>(null);
  const [title, setTitle] = useState("");
  const [batch, setBatch] = useState<Record<string, LabOutcome> | null>(null);

  // Natija har doim JORIY qoidalardan qayta hisoblanadi: qoida o'zgarsa, natija ham shu zahoti o'zgaradi.
  const result = useMemo(() => (ran ? runAnalysis(ran.kind, ran.input, rules, ran.scenarioId || undefined) : null), [ran, rules]);

  function pick(id: string) {
    setSampleId(id);
    const t = tests?.find((x) => x.id === id);
    if (!t) return;
    setKind(t.kind);
    setInput(t.input);
    setScenarioId(t.scenarioId ?? "");
    setRan(null);
  }

  async function saveTest() {
    if (!result || !ran) return toast("Avval «Tekshir» tugmasini bosing.", "error");
    if (!title.trim()) return toast("Test nomini kiriting.", "error");
    const t: LabTest = { id: newId("lab"), title: sanitizeText(title, 120).trim(), kind: ran.kind, scenarioId: ran.scenarioId || undefined, input: ran.input, expectState: result.state, expectRuleIds: result.findings.map((f) => f.ruleId), isDefault: false };
    await db.labTests.add(t);
    await logAudit("labTests", "create", t.id, "Laboratoriya testi saqlandi (kutilgan natija hozirgi natijadan olindi)");
    setTitle("");
    toast("Test saqlandi. Kutilgan natija sifatida hozirgi natija olindi.");
  }

  function runAll() {
    const out: Record<string, LabOutcome> = {};
    for (const t of tests ?? []) out[t.id] = runLabTest(t, rules);
    setBatch(out);
  }

  const passed = batch ? Object.values(batch).filter((o) => o.pass).length : 0;
  const total = batch ? Object.keys(batch).length : 0;

  return (
    <>
      <AdminHeader title="Test laboratoriyasi" text={`Bu yerda ochiq saytdagi bilan AYNAN bir xil qoidalar dvigateli (v${ENGINE_VERSION}) chaqiriladi. Namunalar sintetik (DEMO). PASS/FAIL faqat test haqiqatan bajarilganda ko‘rsatiladi.`} />
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <h2 className="font-bold">Bitta kirishni sinash</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <Select label="Namuna test" value={sampleId} onChange={(e) => pick(e.target.value)} data-testid="lab-sample">
              <option value="">Namunani tanlang…</option>
              {(tests ?? []).map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title}
                </option>
              ))}
            </Select>
            <Select label="Tekshiruv turi" value={kind} onChange={(e) => { setKind(e.target.value as LabTest["kind"]); setRan(null); }} data-testid="lab-kind">
              {(Object.keys(KIND_LABEL) as LabTest["kind"][]).map((k) => (
                <option key={k} value={k}>
                  {KIND_LABEL[k]}
                </option>
              ))}
            </Select>
            <div className="sm:col-span-2">
              <Select label="Holat (ixtiyoriy)" value={scenarioId} onChange={(e) => { setScenarioId(e.target.value); setRan(null); }}>
                <option value="">Barcha qoidalar</option>
                {scenarios.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.titleUz}
                  </option>
                ))}
              </Select>
            </div>
          </div>
          <div className="mt-3">
            <Textarea label="Kirish matni" rows={6} value={input} onChange={(e) => { setInput(e.target.value); setRan(null); }} maxLength={12000} helper="Haqiqiy shaxsiy ma’lumot kiritmang." data-testid="lab-input" />
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button onClick={() => setRan({ at: Date.now(), kind, input, scenarioId })} data-testid="lab-run">
              <Play className="size-4" aria-hidden /> Tekshir
            </Button>
            <Button variant="outline" onClick={() => { setRan(null); setBatch(null); toast(`Qoidalar qayta yuklandi: ${rules.filter((r) => r.enabled).length} tasi yoqilgan.`, "info"); }} data-testid="lab-reload">
              Qoidalarni qayta yukla
            </Button>
          </div>
          <div className="mt-4 flex flex-col gap-2 border-t border-line pt-4 sm:flex-row sm:items-end">
            <div className="flex-1">
              <Input label="Yangi test nomi" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} placeholder="Masalan: DEMO — kuryer xabari" data-testid="lab-title" />
            </div>
            <Button variant="outline" onClick={saveTest} data-testid="lab-save">
              <Save className="size-4" aria-hidden /> Yangi test saqla
            </Button>
          </div>
          {kind === "message" && (
            <div className="mt-4 border-t border-line pt-4" data-testid="lab-live">
              <p className="mb-2 text-xs font-bold tracking-wide text-tile-violet uppercase">Jonli API sinovi (mock emas) — faqat NAMUNA matn bilan</p>
              <AiMessage text={input} platform="Boshqa" localCount={result?.findings.length} />
            </div>
          )}
        </Card>

        <div className="space-y-3" aria-live="polite">
          {ran && result === null && (
            <Callout tone="danger" role="alert">
              Kirish noto‘g‘ri formatda. Chek solishtiruvi uchun JSON kerak: {`{"receipt":{"amount":"..."},"bank":{"seen":"yes","amount":"..."}}`}
            </Callout>
          )}
          {result ? (
            <>
              <p className="text-sm font-semibold" data-testid="lab-state">
                Natija: {STATE_LABEL[result.state]} · {result.findings.length} ta belgi
              </p>
              <ResultView result={result} sources={sources} />
            </>
          ) : (
            !ran && <EmptyState icon={<FlaskConical className="size-6" aria-hidden />} title="Natija shu yerda chiqadi" text="Namuna tanlang yoki matn kiriting va «Tekshir» tugmasini bosing." />
          )}
        </div>
      </div>

      <Card className="mt-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-bold">Saqlangan testlar ({tests?.length ?? 0})</h2>
          <div className="flex flex-wrap gap-2">
            <Button onClick={runAll} data-testid="lab-run-all">
              <Play className="size-4" aria-hidden /> Barchasini o‘tkaz
            </Button>
            <ResetButton label="Boshlang‘ich testlarni tiklash" text="Laboratoriya testlari boshlang‘ich to‘plamga qaytariladi." onReset={async () => { await resetCatalog("labTests"); setBatch(null); }} />
          </div>
        </div>
        {batch && (
          <p className="mt-3 text-sm font-semibold" data-testid="lab-summary">
            O‘tkazildi: {total} ta · PASS: {passed} · FAIL: {total - passed}
          </p>
        )}
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm" data-testid="lab-table">
            <thead className="border-b border-line text-xs text-muted uppercase">
              <tr>
                <th scope="col" className="px-2 py-2">Test</th>
                <th scope="col" className="px-2 py-2">Turi</th>
                <th scope="col" className="px-2 py-2">Kutilgan holat</th>
                <th scope="col" className="px-2 py-2">Natija</th>
                <th scope="col" className="px-2 py-2 text-right">Amal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {(tests ?? []).map((t) => {
                const o = batch?.[t.id];
                return (
                  <tr key={t.id} data-testid="lab-row" data-status={o ? (o.pass ? "PASS" : "FAIL") : "NOT RUN"}>
                    <td className="px-2 py-2 font-medium">{t.title}</td>
                    <td className="px-2 py-2">{KIND_LABEL[t.kind]}</td>
                    <td className="px-2 py-2">
                      {STATE_LABEL[t.expectState]}
                      {t.expectRuleIds.length > 0 && <span className="block text-xs text-muted">{t.expectRuleIds.join(", ")}</span>}
                    </td>
                    <td className="px-2 py-2">
                      {!o ? <Badge>NOT RUN</Badge> : o.pass ? <Badge tone="success">PASS</Badge> : <Badge tone="danger">FAIL</Badge>}
                      {o && !o.pass && <span className="mt-1 block text-xs text-danger">{o.reasons.join(" ")}</span>}
                    </td>
                    <td className="px-2 py-2 text-right">
                      {!t.isDefault && (
                        <button type="button" aria-label={`Testni o‘chirish: ${t.title}`} className="grid size-9 place-items-center rounded-lg text-danger hover:bg-danger-bg" onClick={async () => { await db.labTests.delete(t.id); await logAudit("labTests", "delete", t.id, "Laboratoriya testi o‘chirildi"); }}>
                          <Trash2 className="size-4" aria-hidden />
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}

/* ---------------- Fikrlar ---------------- */

const FB_CAT: Record<Feedback["category"], string> = { ux: "Qulaylik (UX)", bug: "Xatolik", feature: "Yangi imkoniyat" };
const FB_STATUS: Record<Feedback["status"], string> = { open: "Yangi", reviewed: "Ko‘rib chiqildi", resolved: "Yopildi" };
const FB_TONE: Record<Feedback["status"], "primary" | "warning" | "success"> = { open: "primary", reviewed: "warning", resolved: "success" };

export function FeedbackAdmin() {
  const toast = useToast();
  const items = useLiveQuery(() => db.feedback.orderBy("createdAt").reverse().toArray(), []);
  const [status, setStatus] = useState("");
  const [category, setCategory] = useState("");
  const [replies, setReplies] = useState<Record<string, string>>({});
  const [toDelete, setToDelete] = useState<Feedback | null>(null);
  const list = (items ?? []).filter((f) => (!status || f.status === status) && (!category || f.category === category));
  const count = (st: Feedback["status"]) => (items ?? []).filter((f) => f.status === st).length;

  async function setFbStatus(f: Feedback, next: Feedback["status"]) {
    await db.feedback.update(f.id, { status: next });
    await logAudit("feedback", "update", f.id, `Fikr holati: ${FB_STATUS[next]}`);
  }

  return (
    <>
      <AdminHeader
        title="Fikrlar (lokal demo)"
        text="Bu yerda faqat SHU brauzerda «Biz haqimizda» sahifasidagi forma orqali qoldirilgan fikrlar ko‘rinadi. Server yo‘q: boshqa odamlarning fikri kelmaydi va javoblar hech kimga yuborilmaydi."
        actions={
          <Button variant="outline" disabled={!items?.length} onClick={() => downloadBlob(new Blob([JSON.stringify(items ?? [], null, 2)], { type: "application/json" }), `dalilbox-fikrlar-${todayIsoDate()}.json`)} data-testid="fb-export">
            <Download className="size-4" aria-hidden /> Eksport
          </Button>
        }
      />
      <div className="mb-4 grid gap-3 sm:grid-cols-[auto_200px_200px] sm:items-end">
        <p className="text-sm font-semibold" data-testid="fb-counts">
          Jami: {items?.length ?? 0} · Yangi: {count("open")} · Ko‘rib chiqildi: {count("reviewed")} · Yopildi: {count("resolved")}
        </p>
        <Select label="Status" hideLabel value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">Barcha statuslar</option>
          {(Object.keys(FB_STATUS) as Feedback["status"][]).map((st) => (
            <option key={st} value={st}>
              {FB_STATUS[st]}
            </option>
          ))}
        </Select>
        <Select label="Turi" hideLabel value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="">Barcha turlar</option>
          {(Object.keys(FB_CAT) as Feedback["category"][]).map((c) => (
            <option key={c} value={c}>
              {FB_CAT[c]}
            </option>
          ))}
        </Select>
      </div>
      {items === undefined ? (
        <Skeleton className="h-40" />
      ) : list.length === 0 ? (
        <EmptyState title="Fikrlar yo‘q" text="«Biz haqimizda» sahifasidagi forma orqali fikr qoldiring yoki «Sozlamalar»da NAMUNA ma’lumotlarni yuklang." action={<ButtonLink href="/biz-haqimizda#fikr">Fikr qoldirish formasi</ButtonLink>} />
      ) : (
        <ul className="space-y-3" data-testid="fb-list">
          {list.map((f) => (
            <li key={f.id}>
              <Card data-testid="fb-item">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge tone={FB_TONE[f.status] ?? "primary"}>{FB_STATUS[f.status] ?? f.status}</Badge>
                  <Badge>{FB_CAT[f.category]}</Badge>
                  {f.anonymous && <Badge>Anonim</Badge>}
                  {f.isDemo && <DemoBadge />}
                  <span className="ml-auto text-xs text-muted">{fmtDateTime(f.createdAt)}</span>
                </div>
                <p className="mt-2 text-[15px] break-words whitespace-pre-wrap">{f.message}</p>
                <div className="mt-3">
                  <Textarea label="Javob qoralamasi (yuborilmaydi)" rows={2} value={replies[f.id] ?? f.replyDraft} onChange={(e) => setReplies((p) => ({ ...p, [f.id]: e.target.value }))} maxLength={1000} />
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button variant="outline" size="sm" onClick={async () => { await db.feedback.update(f.id, { replyDraft: sanitizeText(replies[f.id] ?? f.replyDraft, 1000) }); toast("Javob qoralamasi saqlandi (yuborilmadi)."); }}>
                    Qoralamani saqlash
                  </Button>
                  <label className="inline-flex items-center gap-1.5 text-sm">
                    <span className="sr-only">Fikr holati</span>
                    <select value={f.status} onChange={(e) => void setFbStatus(f, e.target.value as Feedback["status"])} className="h-9 rounded-lg border border-line bg-surface px-2 text-sm font-semibold" data-testid="fb-status">
                      {(Object.keys(FB_STATUS) as Feedback["status"][]).map((st) => (
                        <option key={st} value={st}>
                          {FB_STATUS[st]}
                        </option>
                      ))}
                    </select>
                  </label>
                  <Button variant="outline" size="sm" data-testid="fb-resolve" onClick={() => void setFbStatus(f, f.status === "resolved" ? "open" : "resolved")}>
                    {f.status === "resolved" ? "Qayta ochish" : "Yopish"}
                  </Button>
                  <Button variant="ghost" size="sm" className="text-danger" onClick={() => setToDelete(f)} data-testid="fb-delete">
                    <Trash2 className="size-4" aria-hidden /> O‘chirish
                  </Button>
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}
      <ConfirmDialog
        open={toDelete !== null}
        onClose={() => setToDelete(null)}
        danger
        title="Fikrni o‘chirasizmi?"
        confirmLabel="O‘chirish"
        text="Fikr shu brauzerdan butunlay o‘chiriladi."
        onConfirm={async () => {
          if (toDelete) {
            await db.feedback.delete(toDelete.id);
            await logAudit("feedback", "delete", toDelete.id, "Fikr o‘chirildi");
            toast("Fikr o‘chirildi.");
          }
          setToDelete(null);
        }}
      />
    </>
  );
}

/* ---------------- Integratsiyalar ---------------- */

type Probe = "idle" | "ok" | "fail" | "busy";

function ProbeBadge({ state }: { state: Probe }) {
  if (state === "ok") return <Badge tone="success">ISHLAYAPTI (hozir sinaldi)</Badge>;
  if (state === "fail") return <Badge tone="danger">XATO (hozir sinaldi)</Badge>;
  if (state === "busy") return <Badge>Sinalmoqda…</Badge>;
  return <Badge tone="warning">Bu sessiyada sinalmagan</Badge>;
}

export function IntegrationsAdmin() {
  const storageOk = useStorageOk();
  const [pdf, setPdf] = useState<Probe>("idle");
  const [qr, setQr] = useState<Probe>("idle");
  const [host, setHost] = useState("");
  const [webRisk, setWebRisk] = useState<ReputationStatus | null | undefined>(undefined);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- manzil faqat brauzerda ma'lum
    setHost(window.location.host);
    let alive = true;
    void fetchReputationStatus().then((s) => alive && setWebRisk(s));
    return () => {
      alive = false;
    };
  }, []);

  async function probePdf() {
    setPdf("busy");
    try {
      const { buildPdfInBrowser } = await import("@/lib/export/pdf");
      const blob = await buildPdfInBrowser({ title: "Sinov", body: "Oʻzbekcha sinov: to‘lov, g‘ilof. Кирилл: тўлов." });
      setPdf(blob.size > 500 ? "ok" : "fail");
    } catch {
      setPdf("fail");
    }
  }
  async function probeQr() {
    setQr("busy");
    try {
      const { decodeQrFromFile } = await import("@/lib/qr/decode");
      const res = await fetch("/demo/namuna-qr.png");
      setQr((await decodeQrFromFile(await res.blob())) ? "ok" : "fail");
    } catch {
      setQr("fail");
    }
  }

  const local = host.startsWith("localhost") || host.startsWith("127.");
  const rows: { name: string; purpose: string; status: React.ReactNode; note: string; action?: React.ReactNode; live: boolean }[] = [
    { live: true, name: "A. Lokal xotira (IndexedDB)", purpose: "Ishlar, dalil fayllari, katalog va sozlamalarni shu brauzerda saqlash.", status: <Flag ok={storageOk} yes="ISHLAYAPTI" no="XATO" />, note: "Brauzer xususiyati. Ma’lumot serverga chiqmaydi." },
    { live: true, name: "B. PDF generatori", purpose: "Murojaat qoralamasini A4 PDF ga aylantirish (o‘zbek lotin va kirill).", status: <ProbeBadge state={pdf} />, note: "pdf-lib + DejaVu Sans, brauzer ichida.", action: <Button size="sm" variant="outline" onClick={probePdf} data-testid="probe-pdf">Sinab ko‘rish</Button> },
    { live: true, name: "C. QR o‘quvchi", purpose: "QR rasm yoki kamera kadri ichidagi matnni ochmasdan o‘qish.", status: <ProbeBadge state={qr} />, note: "BarcodeDetector / jsQR, brauzer ichida. Kamera faqat tugma bosilganda yoqiladi; havola avtomatik ochilmaydi.", action: <Button size="sm" variant="outline" onClick={probeQr} data-testid="probe-qr">Sinab ko‘rish</Button> },
    {
      live: Boolean(webRisk?.configured),
      name: "E. Tashqi xavf bazasi (Google Web Risk)",
      purpose: "Havolani ma’lum zararli/fishing ro‘yxatida qidirish — faqat foydalanuvchi roziligi va tugmasi bilan.",
      status: webRisk === undefined ? <Badge>…</Badge> : webRisk?.configured ? <Badge tone="success">KALIT SOZLANGAN</Badge> : <Badge>ULANMAGAN</Badge>,
      note: webRisk?.configured ? "Server → Google so‘rovi; maxfiy havola va ichki manzillar yuborilmaydi. Narx va shartlarni Google Cloud’da tekshiring." : "WEB_RISK_API_KEY sozlanmagan. Foydalanuvchiga «tashqi baza tekshirilmadi» deb ko‘rsatiladi.",
    },
    { live: false, name: "J. Sayt xatti-harakatini izolyatsiyada tekshirish", purpose: "Saytni sandbox’da ochib, yo‘naltirish, yuklab olish va ruxsat so‘rovlarini kuzatish.", status: <Badge>ULANMAGAN</Badge>, note: "Xavfsiz izolyatsiyalangan provayder yo‘q. Oddiy server yoki Playwright bilan almashtirilmaydi — sayt hech qachon ochilmaydi." },
    { live: false, name: "D. Lokal OCR (brauzerda)", purpose: "Chek rasmidan summa va sanani qurilmaning o‘zida o‘qish.", status: <Badge>ULANMAGAN</Badge>, note: "Lokal OCR yo‘q. Ixtiyoriy o‘qish faqat yuqoridagi Gemini orqali, rozilik bilan. Har qanday o‘qish bank tasdig‘i emas." },
    { live: false, name: "F. Bank va to‘lov tizimlari", purpose: "Sotuvchining o‘z tranzaksiyasini rasmiy API orqali tekshirish.", status: <Badge tone="primary">REJADA</Badge>, note: "Hozir to‘lovni bankdan tekshirish YO‘Q. Faqat rasmiy shartnoma va ruxsat bo‘lgandagina mumkin." },
    { live: false, name: "G. Bulutli login va ma’lumotlar bazasi", purpose: "Akkaunt, qurilmalararo sinxronlash, haqiqiy admin.", status: <Badge tone="primary">REJADA</Badge>, note: "Hozir foydalanuvchi akkauntlari va markaziy baza yo‘q." },
    { live: false, name: "H. E-mail / SMS xabarnoma", purpose: "Foydalanuvchiga eslatma yuborish.", status: <Badge tone="primary">REJADA</Badge>, note: "Hozir hech qanday xabar yuborilmaydi." },
    { live: true, name: "I. Joylashtirish (deploy)", purpose: "Saytni internetda ochish.", status: host ? local ? <Badge>LOKAL: {host}</Badge> : <Badge tone="success">ONLAYN: {host}</Badge> : <Badge>…</Badge>, note: local ? "Hozir sayt shu kompyuterda ishlayapti. Internetga joylashtirish alohida bajariladi." : "Sayt shu manzilda ochilgan (brauzer manzilidan aniqlandi)." },
  ];

  return (
    <>
      <AdminHeader title="Integratsiyalar" text="Har bir xizmatning HAQIQIY holati. «Rejada» degani ishlamaydi degani. Bank logotiplari va «rasmiy hamkor» yozuvlari yo‘q — chunki hamkorlik yo‘q." />
      <GeminiAdmin />
      <div className="space-y-5" data-testid="integrations">
        {[
          { title: "Hozir lokal ishlaydi", live: true, testId: "integrations-live" },
          { title: "Hali ulanmagan", live: false, testId: "integrations-off" },
        ].map((g) => (
          <section key={g.title} data-testid={g.testId}>
            <h2 className="mb-2 flex items-center gap-2 text-sm font-bold tracking-wide text-muted uppercase">
              <span className={g.live ? "size-2 rounded-full bg-success" : "size-2 rounded-full bg-line"} aria-hidden />
              {g.title}
            </h2>
            <div className="grid gap-2.5 md:grid-cols-2">
              {rows
                .filter((r) => r.live === g.live)
                .map((r) => (
                  <Card key={r.name} data-testid="integration-row" className="!p-4">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <h3 className="min-w-0 font-bold">{r.name}</h3>
                      <div className="flex min-w-0 flex-wrap items-center gap-2">
                        {r.status}
                        {r.action}
                      </div>
                    </div>
                    <p className="mt-1 text-sm text-ink/90">{r.purpose}</p>
                    <p className="mt-1 text-[13px] text-muted">{r.note}</p>
                  </Card>
                ))}
            </div>
          </section>
        ))}
      </div>
      <Card className="mt-4">
        <h2 className="font-bold">Bank integratsiyasi — kelajak rejasida</h2>
        <p className="mt-1 text-sm text-muted">U faqat quyidagilarning barchasi bajarilganda mumkin bo‘ladi:</p>
        <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm text-ink/90">
          <li>Bank yoki to‘lov provayderi bilan rasmiy shartnoma va yozma ruxsat.</li>
          <li>Provayderning rasmiy, versiyalangan merchant API hujjatlari.</li>
          <li>Kalitlar faqat serverda saqlanadi — brauzer kodiga hech qachon chiqmaydi.</li>
          <li>Faqat sotuvchining O‘Z tranzaksiyalari tekshiriladi; begona odam chekini emas.</li>
          <li>Webhook imzosini tekshirish, takroriy so‘rovlardan himoya, timeout va qayta urinish.</li>
          <li>Tranzaksiya ID, summa, valyuta va qabul qiluvchi serverda solishtiriladi; audit va eng kam huquq tamoyili.</li>
          <li>Karta raqami, CVV, OTP va parol saqlanmaydi.</li>
          <li>Sandbox → test → xavfsizlik tekshiruvi → ishga tushirish.</li>
          <li>Ruxsat bo‘lmaguncha «avtomatik tekshirish» tugmasi saytda paydo bo‘lmaydi.</li>
        </ol>
      </Card>
    </>
  );
}

/* ---------------- Sozlamalar ---------------- */

const PARTS: { part: CatalogPart; label: string }[] = [
  { part: "scenarios", label: "Holatlar" },
  { part: "rules", label: "Qoidalar" },
  { part: "templates", label: "Shablonlar" },
  { part: "guides", label: "Qo‘llanma va FAQ" },
  { part: "sources", label: "Manbalar" },
  { part: "labTests", label: "Laboratoriya testlari" },
];

export function SettingsAdmin() {
  const toast = useToast();
  const storageOk = useStorageOk();
  const compact = useSetting("compact") === "true";
  const reduce = useSetting("reduceMotion") === "true";
  const demoCount = useLiveQuery(async () => (await db.cases.toArray()).filter((c) => c.isDemo).length, []) ?? 0;
  const [usage, setUsage] = useState("");
  const [importOpen, setImportOpen] = useState(false);
  const [confirm, setConfirm] = useState<"" | "cases" | "all" | "all2">("");

  useEffect(() => {
    void navigator.storage
      ?.estimate?.()
      .then((e) => setUsage(e.usage !== undefined ? `${fmtBytes(e.usage)}${e.quota ? ` / ${fmtBytes(e.quota)}` : ""}` : "aniqlab bo‘lmadi"))
      .catch(() => setUsage("aniqlab bo‘lmadi"));
  }, []);

  async function toggle(key: string, value: boolean, label: string) {
    try {
      await setSetting(key, String(value));
      await logAudit("settings", "update", key, `${label}: ${value ? "yoqildi" : "o‘chirildi"}`);
    } catch (e) {
      toast(storageMessage(e), "error");
    }
  }

  return (
    <>
      <AdminHeader title="Sozlamalar" text="Barcha amallar faqat shu brauzerga ta’sir qiladi. Server yo‘qligi uchun bu yerda boshqa foydalanuvchilarni boshqarib bo‘lmaydi." />
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <h2 className="font-bold">A. Ilova holati</h2>
          <dl className="mt-3 space-y-2 text-sm" data-testid="app-status">
            <div className="flex justify-between gap-3">
              <dt className="text-muted">Ilova versiyasi</dt>
              <dd className="font-semibold">{APP_VERSION}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-muted">Qoidalar dvigateli</dt>
              <dd className="font-semibold">v{ENGINE_VERSION}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-muted">Ma’lumotlar sxemasi</dt>
              <dd className="font-semibold">v{SCHEMA_VERSION}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-muted">Lokal xotira</dt>
              <dd>
                <Flag ok={storageOk} yes="Ishlayapti" no="Xato" />
              </dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-muted">Band xotira (brauzer bahosi)</dt>
              <dd className="font-semibold">{usage || "…"}</dd>
            </div>
          </dl>
        </Card>

        <Card>
          <h2 className="font-bold">B. Ko‘rinish</h2>
          <p className="mt-3 mb-1.5 text-sm font-semibold">Rang rejimi</p>
          <ThemeSwitcher testId="theme-settings" />
          <p className="mt-1.5 text-[13px] text-muted">«Avtomatik» qurilmangiz sozlamasiga ergashadi va u o‘zgarsa darhol almashadi. Tanlov shu brauzerda saqlanadi (ochiq sayt va admin uchun umumiy).</p>
          <div className="mt-2 divide-y divide-line" data-testid="appearance">
            <Switch label="Ixcham kartalar" checked={compact} onChange={(v) => toggle("compact", v, "Ixcham kartalar")} id="set-compact" />
            <Switch label="Animatsiyani kamaytirish" checked={reduce} onChange={(v) => toggle("reduceMotion", v, "Animatsiyani kamaytirish")} id="set-reduce" />
          </div>
          <p className="mt-2 text-[13px] text-muted">Sozlama shu brauzerda saqlanadi va sahifa yangilangandan keyin ham qoladi. Qurilmangizda «harakatni kamaytirish» yoqilgan bo‘lsa, animatsiya baribir kamaytiriladi.</p>
        </Card>

        <Card>
          <h2 className="font-bold">C. Zaxira nusxa</h2>
          <p className="mt-1 text-sm text-muted">To‘liq nusxa ishlar, dalil fayllari va katalogni o‘z ichiga oladi. Fayl shifrlanmagan — unda shaxsiy ma’lumot bo‘lishi mumkin.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button
              variant="secondary"
              data-testid="backup-full"
              onClick={async () => {
                try {
                  await downloadBackup(undefined, "full");
                  toast("To‘liq zaxira nusxa yuklab olindi.");
                } catch (e) {
                  toast(storageMessage(e), "error");
                }
              }}
            >
              <Download className="size-4" aria-hidden /> To‘liq eksport
            </Button>
            <Button variant="outline" onClick={() => setImportOpen(true)} data-testid="backup-import">
              <FileUp className="size-4" aria-hidden /> Import
            </Button>
          </div>
        </Card>

        <Card>
          <h2 className="font-bold">G. Hakaton namoyish rejimi</h2>
          <p className="mt-1 text-sm text-muted">
            NAMUNA ishlar va fikrlar qo‘shiladi. Ular hamma joyda «NAMUNA · haqiqiy emas» deb belgilanadi. Hozir: <strong data-testid="demo-count">{demoCount}</strong> ta namuna ish.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button
              data-testid="demo-seed"
              onClick={async () => {
                try {
                  await seedDemo();
                  toast("NAMUNA ma’lumotlar qo‘shildi.");
                } catch (e) {
                  toast(storageMessage(e), "error");
                }
              }}
            >
              Namuna ma’lumotlarni yuklash
            </Button>
            <Button
              variant="outline"
              data-testid="demo-remove"
              disabled={demoCount === 0}
              onClick={async () => {
                await removeDemo();
                toast("NAMUNA ma’lumotlar olib tashlandi.");
              }}
            >
              Namunalarni olib tashlash
            </Button>
          </div>
        </Card>

        <Card className="lg:col-span-2">
          <h2 className="font-bold">D. Boshlang‘ich holatga qaytarish</h2>
          <p className="mt-1 text-sm text-muted">Katalog qismlarini alohida tiklash mumkin. Bu ishlaringizga ta’sir qilmaydi.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {PARTS.map((p) => (
              <ResetButton key={p.part} label={`${p.label}ni tiklash`} text={`«${p.label}» boshlang‘ich holatga qaytariladi. O‘zingiz kiritgan o‘zgarishlar o‘chadi.`} onReset={() => resetCatalog(p.part)} testId={`reset-${p.part}`} />
            ))}
          </div>
          <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-4">
            <Button variant="outline" className="text-danger" onClick={() => setConfirm("cases")} data-testid="settings-wipe-cases">
              <Trash2 className="size-4" aria-hidden /> Barcha ishlarni o‘chirish
            </Button>
            <Button variant="danger" onClick={() => setConfirm("all")} data-testid="settings-reset-all">
              Hammasini reset qilish
            </Button>
          </div>
        </Card>

        <Card>
          <h2 className="font-bold">E. Maxfiylik</h2>
          <p className="mt-1 text-sm text-ink/90">Ma’lumotlar faqat shu brauzerda saqlanadi, serverga yuborilmaydi. Sayt cookie qo‘ymaydi va kuzatuvchi skriptlardan foydalanmaydi.</p>
          <ButtonLink href="/maxfiylik" variant="outline" className="mt-3">
            Maxfiylik sahifasi
          </ButtonLink>
        </Card>
        <Card>
          <h2 className="font-bold">F. Integratsiyalar</h2>
          <p className="mt-1 text-sm text-ink/90">Bu yerda maxfiy kalit kiritish maydoni yo‘q va bo‘lmaydi: kalitlar brauzerda saqlanmasligi kerak.</p>
          <ButtonLink href="/admin/integratsiyalar" variant="outline" className="mt-3">
            Integratsiyalar holati
          </ButtonLink>
        </Card>
      </div>

      <ImportDialog open={importOpen} onClose={() => setImportOpen(false)} allowCatalog />
      <ConfirmDialog
        open={confirm === "cases"}
        onClose={() => setConfirm("")}
        danger
        title="Barcha ishlarni o‘chirasizmi?"
        confirmLabel="Ha, o‘chirish"
        requireText="O‘CHIRISH"
        text="Shu brauzerdagi barcha ishlar, dalil fayllari va qoralamalar o‘chiriladi. Katalog saqlanib qoladi. Buni qaytarib bo‘lmaydi."
        onConfirm={async () => {
          await wipeUserData();
          toast("Barcha ishlar o‘chirildi.");
          setConfirm("");
        }}
      />
      <ConfirmDialog open={confirm === "all"} onClose={() => setConfirm("")} danger title="Hammasini reset qilish" confirmLabel="Davom etish" text="Ishlar, dalil fayllari, katalogdagi barcha o‘zgarishlar, fikrlar, sozlamalar va audit tarixi o‘chiriladi." onConfirm={() => setConfirm("all2")} />
      <ConfirmDialog
        open={confirm === "all2"}
        onClose={() => setConfirm("")}
        danger
        title="Oxirgi tasdiq"
        confirmLabel="Ha, hammasini o‘chirish"
        requireText="O‘CHIRISH"
        text="Bu amalni qaytarib bo‘lmaydi. Sayt birinchi ochilgandagi holatga qaytadi."
        onConfirm={async () => {
          try {
            await resetEverything();
            toast("Hammasi boshlang‘ich holatga qaytarildi.");
          } catch (e) {
            toast(storageMessage(e), "error");
          }
          setConfirm("");
        }}
      />
    </>
  );
}

/* ---------------- Audit ---------------- */

const ACTION_LABEL: Record<AuditEntry["action"], string> = { create: "Yaratish", update: "O‘zgartirish", archive: "Arxivlash", restore: "Tiklash", delete: "O‘chirish", reset: "Reset", import: "Import", export: "Eksport", analyze: "AI tahlil" };

const AUDIT_PAGE = 25;

export function auditCsv(rows: AuditEntry[]): string {
  return toCsv(["Vaqt", "Bo‘lim", "Amal", "Xulosa", "Obyekt ID"], rows.map((a) => [a.timestamp, a.category, ACTION_LABEL[a.action] ?? a.action, a.summary, a.entityId].map((v) => String(v ?? ""))));
}

export function AuditAdmin() {
  const toast = useToast();
  const items = useLiveQuery(() => db.audit.orderBy("timestamp").reverse().limit(500).toArray(), []);
  const [category, setCategory] = useState("");
  const [action, setAction] = useState("");
  const [query, setQuery] = useState("");
  const [from, setFrom] = useState("");
  const [confirm, setConfirm] = useState(false);
  const [page, setPage] = useState(0);
  const categories = [...new Set((items ?? []).map((a) => a.category))].sort();
  const list = (items ?? []).filter((a) => (!category || a.category === category) && (!action || a.action === action) && (!from || a.timestamp.slice(0, 10) >= from) && (!query || `${a.summary} ${a.entityId}`.toLowerCase().includes(query.toLowerCase())));
  const pages = Math.max(1, Math.ceil(list.length / AUDIT_PAGE));
  const current = Math.min(page, pages - 1);
  const shown = list.slice(current * AUDIT_PAGE, current * AUDIT_PAGE + AUDIT_PAGE);
  const filter = <T,>(set: (v: T) => void) => (v: T) => {
    set(v);
    setPage(0);
  };

  return (
    <>
      <AdminHeader
        title="Audit (lokal tarix)"
        text="Shu brauzerda bajarilgan o‘zgarishlar tarixi. Bu server auditi yoki rasmiy dalil emas. Ish matni, fayl mazmuni va shaxsiy ma’lumot bu yerga yozilmaydi. O‘zgarishni avtomatik ortga qaytarish imkoni yo‘q."
        actions={
          <>
            <Button variant="outline" disabled={!items?.length} onClick={() => downloadBlob(new Blob([JSON.stringify(items ?? [], null, 2)], { type: "application/json" }), `dalilbox-audit-${todayIsoDate()}.json`)} data-testid="audit-export">
              <Download className="size-4" aria-hidden /> JSON
            </Button>
            <Button variant="outline" disabled={!list.length} onClick={() => downloadBlob(new Blob([auditCsv(list)], { type: "text/csv;charset=utf-8" }), `dalilbox-audit-${todayIsoDate()}.csv`)} data-testid="audit-export-csv">
              <Download className="size-4" aria-hidden /> CSV
            </Button>
            <Button variant="outline" className="text-danger" disabled={!items?.length} onClick={() => setConfirm(true)} data-testid="audit-clear">
              <Trash2 className="size-4" aria-hidden /> Tozalash
            </Button>
          </>
        }
      />
      <div className="mb-4 grid gap-3 rounded-2xl border border-line bg-surface p-3 sm:grid-cols-2 lg:grid-cols-4">
        <Input label="Qidirish" hideLabel placeholder="Xulosa yoki ID bo‘yicha" value={query} onChange={(e) => filter(setQuery)(e.target.value)} data-testid="audit-search" />
        <Select label="Bo‘lim" hideLabel value={category} onChange={(e) => filter(setCategory)(e.target.value)}>
          <option value="">Barcha bo‘limlar</option>
          {categories.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </Select>
        <Select label="Amal" hideLabel value={action} onChange={(e) => filter(setAction)(e.target.value)}>
          <option value="">Barcha amallar</option>
          {(Object.keys(ACTION_LABEL) as AuditEntry["action"][]).map((a) => (
            <option key={a} value={a}>
              {ACTION_LABEL[a]}
            </option>
          ))}
        </Select>
        <Input label="Shu sanadan" hideLabel type="date" value={from} onChange={(e) => filter(setFrom)(e.target.value)} aria-label="Shu sanadan boshlab" />
      </div>
      {items === undefined ? (
        <Skeleton className="h-64" />
      ) : list.length === 0 ? (
        <EmptyState title={items.length === 0 ? "Audit tarixi bo‘sh" : "Mos yozuv topilmadi"} text={items.length === 0 ? "Katalog yoki ishlarda o‘zgarish qilinganda bu yerda qayd paydo bo‘ladi." : "Filtrlarni o‘zgartiring."} />
      ) : (
        <Card pad={false} className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm" data-testid="audit-table">
              <thead className="border-b border-line bg-bg text-xs text-muted uppercase">
                <tr>
                  <th scope="col" className="px-4 py-3">Vaqt</th>
                  <th scope="col" className="px-4 py-3">Bo‘lim</th>
                  <th scope="col" className="px-4 py-3">Amal</th>
                  <th scope="col" className="px-4 py-3">Xulosa</th>
                  <th scope="col" className="px-4 py-3">Obyekt ID</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {shown.map((a) => (
                  <tr key={a.id} data-testid="audit-row">
                    <td className="px-4 py-2.5 whitespace-nowrap">{fmtDateTime(a.timestamp)}</td>
                    <td className="px-4 py-2.5">{a.category}</td>
                    <td className="px-4 py-2.5">
                      <Badge>{ACTION_LABEL[a.action]}</Badge>
                    </td>
                    <td className="max-w-[420px] px-4 py-2.5 break-words">{a.summary}</td>
                    <td className="px-4 py-2.5 font-mono text-xs break-all text-muted">{a.entityId.slice(0, 22)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-2 text-xs text-muted">
            <span data-testid="audit-page-info">
              {list.length} ta yozuv (oxirgi 500 tadan) · {current * AUDIT_PAGE + 1}–{Math.min(list.length, (current + 1) * AUDIT_PAGE)} · sahifa {current + 1} / {pages}
            </span>
            <span className="flex gap-1.5">
              <Button variant="outline" size="sm" disabled={current === 0} onClick={() => setPage(current - 1)} data-testid="audit-page-prev">
                Oldingi
              </Button>
              <Button variant="outline" size="sm" disabled={current >= pages - 1} onClick={() => setPage(current + 1)} data-testid="audit-page-next">
                Keyingi
              </Button>
            </span>
          </div>
        </Card>
      )}
      <ConfirmDialog
        open={confirm}
        onClose={() => setConfirm(false)}
        danger
        title="Audit tarixini tozalaysizmi?"
        confirmLabel="Tozalash"
        text="Shu brauzerdagi barcha audit yozuvlari o‘chiriladi."
        onConfirm={async () => {
          await db.audit.clear();
          toast("Audit tarixi tozalandi.");
          setConfirm(false);
        }}
      />
    </>
  );
}
