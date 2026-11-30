import type { AnalysisResult } from "@/types/domain";
import type { MessageAnalysis, UrlExplanationResult } from "@/lib/ai/schemas";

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

export function urlToResult(a: UrlExplanationResult, model: string, kind: "url" | "qr"): AnalysisResult {
  return {
    kind,
    state: a.risks.length ? "findings" : "no-findings",
    level: a.risks.length ? "caution" : undefined,
    findings: a.risks.map((p, i) => ({ ruleId: `gemini-${i + 1}`, title: p.label, severity: "caution", reason: `${p.explanation} (dalil: ${p.evidenceId})`, advice: a.safeNextSteps[0] ?? "Havolani ochishdan oldin rasmiy manbadan tekshiring." })),
    details: [
      { label: "Manba", value: `Gemini AI sharhi (${model}) — lokal dalillar asosida` },
      { label: "Xulosa", value: a.summary },
      { label: "Tayangan dalillar", value: a.supportingEvidenceIds.join(", ") || "—" },
    ],
    inputsChecked: ["Maskalangan havola yozilishi", "Lokal dalillar"],
    limitations: [AI_LIMIT, a.limitation, ...a.whatUnknown],
    generatedAt: new Date().toISOString(),
    engineVersion: `gemini:${model}`,
  };
}
