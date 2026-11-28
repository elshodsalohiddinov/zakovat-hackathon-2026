import type { AnalysisResult } from "@/types/domain";
import type { MessageAnalysis, UrlExplanation } from "@/lib/ai/schemas";

const AI_LIMIT = "Bu Gemini AI taxmini — bank, platforma yoki davlat tasdig‘i emas. Xato bo‘lishi mumkin.";

/** AI natijasini ishga saqlash uchun umumiy natija formatiga o'tkazadi (manba aniq belgilanadi). */
export function messageToResult(a: MessageAnalysis, model: string): AnalysisResult {
  const level = a.observedRedFlags.some((f) => f.severity === "high") ? "high" : a.observedRedFlags.length ? "caution" : undefined;
  return {
    kind: "message",
    state: a.observedRedFlags.length ? "findings" : "no-findings",
    level,
    findings: a.observedRedFlags.map((f, i) => ({ ruleId: `gemini-${i + 1}`, title: f.label, severity: f.severity, snippet: f.excerpt, reason: f.explanation, advice: f.safeNextStep })),
    details: [
      { label: "Manba", value: `Gemini AI (${model})` },
      { label: "Xulosa", value: a.summary },
    ],
    inputsChecked: ["Maskalangan xabar matni"],
    limitations: [AI_LIMIT, ...a.unknowns],
    generatedAt: new Date().toISOString(),
    engineVersion: `gemini:${model}`,
  };
}

export function urlToResult(a: UrlExplanation, model: string, kind: "url" | "qr"): AnalysisResult {
  return {
    kind,
    state: a.points.length ? "findings" : "no-findings",
    level: a.points.length ? "caution" : undefined,
    findings: a.points.map((p, i) => ({ ruleId: `gemini-${i + 1}`, title: p.label, severity: "caution", reason: p.explanation, advice: a.saferSteps[0] ?? "Havolani ochishdan oldin rasmiy manbadan tekshiring." })),
    details: [
      { label: "Manba", value: `Gemini AI izohi (${model})` },
      { label: "Xulosa", value: a.summary },
    ],
    inputsChecked: ["Tozalangan havola yozilishi", "Lokal belgilar"],
    limitations: [AI_LIMIT, "Sayt ochilmadi va internetda tekshirilmadi.", ...a.notChecked],
    generatedAt: new Date().toISOString(),
    engineVersion: `gemini:${model}`,
  };
}
