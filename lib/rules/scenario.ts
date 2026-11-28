import type { AnalysisResult, CaseEvent, CaseFact, Finding, RiskRule } from "@/types/domain";
import type { FormField } from "@/data/scenario-forms";
import { ENGINE_VERSION, analyzeText, topSeverity } from "@/lib/rules/engine";
import { analyzeUrl } from "@/lib/rules/url";
import { parseAmount } from "@/lib/receipt/compare";
import { newId } from "@/lib/security/sanitize";

export type FormValues = Record<string, string>;

export function validateForm(fields: FormField[], values: FormValues): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const f of fields) {
    const v = (values[f.key] ?? "").trim();
    if (!v) {
      if (f.required) errors[f.key] = "Bu maydonni to‘ldiring.";
      continue;
    }
    if (f.type === "amount" && !Number.isFinite(parseAmount(v))) errors[f.key] = "Summani to‘g‘ri kiriting (masalan, 150 000).";
    if (f.type === "date" && (!/^\d{4}-\d{2}-\d{2}$/.test(v) || Number.isNaN(Date.parse(v)))) errors[f.key] = "Sanani to‘g‘ri kiriting.";
  }
  return errors;
}

/** Formadagi matn va havola maydonlarini qoidalar bilan tekshiradi. Tekshiriladigan narsa bo'lmasa null. */
export function analyzeScenario(fields: FormField[], values: FormValues, rules: RiskRule[], scenarioId: string): AnalysisResult | null {
  const text = fields
    .filter((f) => f.analyze)
    .map((f) => (values[f.key] ?? "").trim())
    .filter(Boolean)
    .join("\n");
  const urls = fields
    .filter((f) => f.urlCheck)
    .map((f) => (values[f.key] ?? "").trim())
    .filter(Boolean);
  if (!text && urls.length === 0) return null;

  const findings: Finding[] = [];
  const details: AnalysisResult["details"] = [];
  const limitations = new Set<string>();
  const inputsChecked: string[] = [];
  let analyzed = false;

  if (text) {
    const r = analyzeText(text, rules, { scenarioId });
    if (r.state !== "insufficient") analyzed = true;
    findings.push(...r.findings);
    r.limitations.forEach((l) => limitations.add(l));
    inputsChecked.push(...r.inputsChecked);
  }
  for (const u of urls) {
    const r = analyzeUrl(u, rules, { scenarioId });
    if (r.state !== "insufficient") analyzed = true;
    findings.push(...r.findings);
    details.push(...r.details.filter((d) => ["Sayt nomi (hostname)", "Obro‘ tekshiruvi"].includes(d.label)));
    r.limitations.forEach((l) => limitations.add(l));
    inputsChecked.push(...r.inputsChecked);
  }

  return {
    kind: "scenario",
    state: findings.length > 0 ? "findings" : analyzed ? "no-findings" : "insufficient",
    level: topSeverity(findings),
    findings,
    details,
    inputsChecked,
    limitations: [...limitations],
    generatedAt: new Date().toISOString(),
    engineVersion: ENGINE_VERSION,
  };
}

export function buildEvents(fields: FormField[], values: FormValues): CaseEvent[] {
  return fields
    .filter((f) => f.type === "date" && f.eventTitle && values[f.key])
    .map((f) => ({ id: newId("ev"), date: values[f.key], title: f.eventTitle!, description: "", attachmentIds: [], sourceType: "user" as const }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

export function buildFacts(fields: FormField[], values: FormValues): CaseFact[] {
  return fields.filter((f) => (values[f.key] ?? "").trim()).map((f) => ({ key: f.key, label: f.label, value: values[f.key].trim() }));
}

/** Muddati o'tgan va'dalar haqida eslatmalar (faqat foydalanuvchi kiritgan sanalar asosida). */
export function deadlineNotes(fields: FormField[], values: FormValues, todayIso: string): string[] {
  const notes: string[] = [];
  for (const f of fields) {
    const v = values[f.key];
    if (!f.deadline || !v) continue;
    const days = Math.floor((Date.parse(todayIso) - Date.parse(v)) / 86_400_000);
    if (days > 0) notes.push(`«${f.label}» ${days} kun oldin o‘tgan.`);
    else if (days === 0) notes.push(`«${f.label}» — bugun.`);
    else notes.push(`«${f.label}» gacha ${-days} kun bor.`);
  }
  return notes;
}

export function mappedValue(fields: FormField[], values: FormValues, target: NonNullable<FormField["map"]>): string {
  const f = fields.find((x) => x.map === target);
  return f ? (values[f.key] ?? "").trim() : "";
}
