"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { CalendarClock, CircleAlert, ListChecks } from "lucide-react";
import type { AnalysisResult, CaseEvent, OwnerRole, Scenario } from "@/types/domain";
import { Button, Callout, Card, DemoBadge } from "@/components/ui/basic";
import { Input, Select, Textarea } from "@/components/ui/form";
import { useToast } from "@/components/ui/overlay";
import { ResultView } from "@/features/checks/ResultView";
import { type FormField, formFor } from "@/data/scenario-forms";
import { useRules, useSources } from "@/lib/db/hooks";
import { createCase } from "@/lib/db/repo";
import { storageMessage } from "@/lib/db/db";
import { ROLE_LABEL, fmtDate, todayIsoDate } from "@/lib/format";
import { parseAmount } from "@/lib/receipt/compare";
import { type FormValues, analyzeScenario, buildEvents, buildFacts, deadlineNotes, mappedValue, validateForm } from "@/lib/rules/scenario";
import { newId, nowIso } from "@/lib/security/sanitize";

function demoValue(f: FormField, i: number): string {
  if (f.type === "select") return f.options?.[0] ?? "";
  if (f.type === "date") return `2026-11-${String(10 + i * 2).padStart(2, "0")}`;
  if (f.type === "amount") return "150 000";
  if (f.urlCheck) return "http://192.0.2.10/namuna-dokon";
  if (f.type === "textarea") return f.analyze ? "Oldindan to‘lov qiling, faqat bugun! Tasdiqlash uchun SMS kodni ayting." : "Buyurtma qilingan mahsulot belgilangan sanada yetkazilmadi, sotuvchi javob bermayapti.";
  return "Onlayn do‘kon (misol)";
}

interface Outcome {
  analysis: AnalysisResult | null;
  events: CaseEvent[];
  notes: string[];
}

export function ScenarioForm({ scenario }: { scenario: Scenario }) {
  const fields = useMemo(() => formFor(scenario.slug), [scenario.slug]);
  const rules = useRules();
  const sources = useSources();
  const router = useRouter();
  const toast = useToast();
  const [values, setValues] = useState<FormValues>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [demo, setDemo] = useState(false);
  const [title, setTitle] = useState("");
  const [role, setRole] = useState<OwnerRole>(scenario.actor === "seller" ? "seller" : "buyer");
  const [busy, setBusy] = useState(false);
  const [saveError, setSaveError] = useState("");

  const set = (key: string, v: string) => {
    setValues((p) => ({ ...p, [key]: v }));
    setOutcome(null);
  };

  function submit() {
    const e = validateForm(fields, values);
    setErrors(e);
    if (Object.keys(e).length > 0) {
      setOutcome(null);
      return;
    }
    const seller = mappedValue(fields, values, "sellerName");
    setTitle(`${scenario.titleUz}${seller ? ` — ${seller}` : ""}`.slice(0, 160));
    setOutcome({ analysis: analyzeScenario(fields, values, rules, scenario.id), events: buildEvents(fields, values), notes: deadlineNotes(fields, values, todayIsoDate()) });
  }

  async function save() {
    if (!outcome) return;
    if (!title.trim()) return setSaveError("Ish sarlavhasini kiriting.");
    setBusy(true);
    setSaveError("");
    try {
      const amount = parseAmount(mappedValue(fields, values, "amount"));
      const record = await createCase({
        ownerRole: role,
        scenario,
        title,
        description: mappedValue(fields, values, "description"),
        amount: Number.isFinite(amount) ? amount : undefined,
        purchaseDate: mappedValue(fields, values, "purchaseDate") || undefined,
        sellerName: mappedValue(fields, values, "sellerName") || undefined,
        sellerContact: mappedValue(fields, values, "sellerContact") || undefined,
        facts: buildFacts(fields, values),
        events: outcome.events,
        observations: outcome.analysis ? [{ id: newId("obs"), createdAt: nowIso(), inputSummary: `«${scenario.titleUz}» formasi bo‘yicha tekshiruv`, result: outcome.analysis }] : [],
        isDemo: demo,
      });
      toast("Ish shu qurilmada saqlandi. Endi dalil fayllarini qo‘shing.");
      router.push(`/dalillar/${record.id}`);
    } catch (e) {
      setSaveError(storageMessage(e));
      setBusy(false);
    }
  }

  const promised = fields.find((f) => f.compareSide === "promised");
  const actual = fields.find((f) => f.compareSide === "actual");

  return (
    <div className="space-y-5">
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold">Vaziyatingizni kiriting</h2>
          <div className="flex items-center gap-2">
            {demo && <DemoBadge />}
            <Button
              variant="ghost"
              size="sm"
              data-testid="scenario-demo"
              onClick={() => {
                setValues(Object.fromEntries(fields.map((f, i) => [f.key, demoValue(f, i)])));
                setDemo(true);
                setErrors({});
                setOutcome(null);
              }}
            >
              Namuna bilan to‘ldirish
            </Button>
          </div>
        </div>
        <p className="mt-1 text-sm text-muted">Faqat o‘zingiz bilgan faktlarni yozing. Ma’lumot serverga yuborilmaydi.</p>
        <form
          className="mt-4 grid gap-4 sm:grid-cols-2"
          noValidate
          data-testid="scenario-form"
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          {fields.map((f) => {
            const common = { label: f.label, required: f.required, error: errors[f.key], helper: f.helper, "data-testid": `field-${f.key}` };
            const value = values[f.key] ?? "";
            if (f.type === "textarea")
              return (
                <div key={f.key} className="sm:col-span-2">
                  <Textarea {...common} value={value} onChange={(e) => set(f.key, e.target.value)} maxLength={5000} placeholder={f.placeholder} />
                </div>
              );
            if (f.type === "select")
              return (
                <Select key={f.key} {...common} value={value} onChange={(e) => set(f.key, e.target.value)}>
                  <option value="">Tanlang…</option>
                  {f.options?.map((o) => (
                    <option key={o}>{o}</option>
                  ))}
                </Select>
              );
            return (
              <div key={f.key} className={f.urlCheck ? "sm:col-span-2" : undefined}>
                <Input
                  {...common}
                  type={f.type === "date" ? "date" : "text"}
                  inputMode={f.type === "amount" ? "decimal" : undefined}
                  value={value}
                  onChange={(e) => set(f.key, e.target.value)}
                  maxLength={f.urlCheck ? 2000 : 200}
                  placeholder={f.placeholder ?? (f.type === "amount" ? "150 000" : undefined)}
                  autoComplete="off"
                />
              </div>
            );
          })}
          <div className="sm:col-span-2">
            <Button type="submit" data-testid="scenario-submit">
              Tekshirish va tartibga solish
            </Button>
          </div>
        </form>
        {Object.keys(errors).length > 0 && (
          <Callout tone="danger" role="alert" className="mt-4">
            <span data-testid="form-errors">{Object.keys(errors).length} ta maydonni to‘g‘rilang.</span>
          </Callout>
        )}
      </Card>

      {outcome && (
        <div className="animate-fade-up space-y-4" data-testid="scenario-outcome" aria-live="polite">
          {promised && actual && (
            <Card>
              <h3 className="font-bold">E’londa va amalda</h3>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-line bg-bg p-3">
                  <p className="text-xs font-bold text-muted uppercase">E’londa (siz aytgan)</p>
                  <p className="mt-1 text-sm whitespace-pre-wrap">{values[promised.key]}</p>
                </div>
                <div className="rounded-xl border border-danger-line bg-danger-bg p-3">
                  <p className="text-xs font-bold text-danger uppercase">Amalda (siz aytgan)</p>
                  <p className="mt-1 text-sm whitespace-pre-wrap">{values[actual.key]}</p>
                </div>
              </div>
            </Card>
          )}

          {outcome.events.length > 0 && (
            <Card>
              <h3 className="flex items-center gap-2 font-bold">
                <CalendarClock className="size-5 text-primary" aria-hidden /> Voqealar ketma-ketligi
              </h3>
              <ol className="mt-3 space-y-2 border-l-2 border-line pl-4">
                {outcome.events.map((ev) => (
                  <li key={ev.id} className="relative text-sm">
                    <span className="absolute top-1.5 -left-[21px] size-2.5 rounded-full bg-primary" aria-hidden />
                    <span className="font-semibold">{fmtDate(ev.date)}</span> — {ev.title}
                  </li>
                ))}
              </ol>
              {outcome.notes.map((n) => (
                <p key={n} className="mt-3 flex items-start gap-2 text-sm font-medium text-warning">
                  <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden /> <span className="text-ink">{n}</span>
                </p>
              ))}
            </Card>
          )}

          {outcome.analysis && <ResultView result={outcome.analysis} sources={sources} />}

          <Card>
            <h3 className="flex items-center gap-2 font-bold">
              <ListChecks className="size-5 text-primary" aria-hidden /> Qaysi dalillar kerak bo‘ladi
            </h3>
            <ul className="mt-3 space-y-1.5 text-sm">
              {scenario.evidenceChecklist.map((c) => (
                <li key={c} className="flex items-start gap-2">
                  <span className="mt-0.5 rounded border border-line bg-bg px-1.5 text-[11px] font-bold text-muted">YO‘Q</span> {c}
                </li>
              ))}
            </ul>
            <p className="mt-3 text-[13px] text-muted">Hozircha hech bir dalil biriktirilmagan. Ishni saqlagach, fayllarni «Dalillar» bo‘limida qo‘shasiz.</p>
          </Card>

          <Card>
            <h3 className="font-bold">Ish sifatida saqlash</h3>
            <div className="mt-3 grid gap-4 sm:grid-cols-[1fr_200px]">
              <Input label="Ish sarlavhasi" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={160} required data-testid="scenario-case-title" />
              <Select label="Rolingiz" value={role} onChange={(e) => setRole(e.target.value as OwnerRole)}>
                {(Object.keys(ROLE_LABEL) as OwnerRole[]).map((r) => (
                  <option key={r} value={r}>
                    {ROLE_LABEL[r]}
                  </option>
                ))}
              </Select>
            </div>
            {saveError && (
              <Callout tone="danger" role="alert" className="mt-3">
                {saveError}
              </Callout>
            )}
            <div className="mt-4">
              <Button onClick={save} loading={busy} data-testid="scenario-save">
                Ishni saqlash va dalil qo‘shish
              </Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
