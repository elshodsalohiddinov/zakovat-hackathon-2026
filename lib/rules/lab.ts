import type { AnalysisResult, LabTest, RiskRule } from "@/types/domain";
import { analyzeText } from "@/lib/rules/engine";
import { analyzeQrContent, analyzeUrl } from "@/lib/rules/url";
import { type BankFields, type ReceiptFields, compareReceipt } from "@/lib/receipt/compare";

export interface LabOutcome {
  result: AnalysisResult | null;
  pass: boolean;
  reasons: string[];
}

const EMPTY_RECEIPT: ReceiptFields = { amount: "", dateTime: "", txId: "", recipient: "", sender: "", note: "" };
const EMPTY_BANK: BankFields = { seen: "unchecked", amount: "", dateTime: "", note: "", orderId: "" };

/** Test laboratoriyasi va unit testlar AYNAN shu funksiya orqali ayni bir dvigatelni chaqiradi. */
export function runAnalysis(kind: LabTest["kind"], input: string, rules: RiskRule[], scenarioId?: string): AnalysisResult | null {
  if (kind === "message") return analyzeText(input, rules, { scenarioId });
  if (kind === "url") return analyzeUrl(input, rules, { scenarioId });
  if (kind === "qrtext") return analyzeQrContent(input, rules, scenarioId);
  try {
    const parsed = JSON.parse(input) as { receipt?: Partial<ReceiptFields>; bank?: Partial<BankFields> };
    return compareReceipt({ ...EMPTY_RECEIPT, ...parsed.receipt }, { ...EMPTY_BANK, ...parsed.bank });
  } catch {
    return null;
  }
}

export function runLabTest(test: LabTest, rules: RiskRule[]): LabOutcome {
  const result = runAnalysis(test.kind, test.input, rules, test.scenarioId);
  if (!result) return { result: null, pass: false, reasons: ["Kirish ma’lumoti noto‘g‘ri formatda (chek testi uchun JSON kerak)."] };
  const reasons: string[] = [];
  if (result.state !== test.expectState) reasons.push(`Holat: kutilgan «${test.expectState}», amalda «${result.state}».`);
  const hit = new Set(result.findings.map((f) => f.ruleId));
  for (const id of test.expectRuleIds) if (!hit.has(id)) reasons.push(`Kutilgan belgi topilmadi: ${id}.`);
  if (test.expectDetail && !result.details.some((d) => d.value === test.expectDetail)) reasons.push(`Kutilgan tafsilot yo‘q: «${test.expectDetail}».`);
  return { result, pass: reasons.length === 0, reasons };
}
