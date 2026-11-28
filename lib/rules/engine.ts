import type { AnalysisResult, Finding, RiskRule, Severity } from "@/types/domain";
import { MAX_TEXT, compileSafeRegex, escapeRegex, sanitizeText } from "@/lib/security/sanitize";

export const ENGINE_VERSION = "1.0.0";

export const LIMITATION_RULES =
  "Natija faqat matndagi rasmiy belgilarga asoslangan. Bu firibgarlik ehtimoli foizi emas va yakuniy xulosa emas.";
export const LIMITATION_NO_FINDINGS = "Belgi topilmagani xavfsizlik kafolati emas.";

const APOSTROPHES = /[ʻʼ’‘`´']/g;

const CYR_MAP: Record<string, string> = {
  а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "yo", ж: "j", з: "z", и: "i", й: "y", к: "k", л: "l", м: "m",
  н: "n", о: "o", п: "p", р: "r", с: "s", т: "t", у: "u", ф: "f", х: "x", ц: "ts", ч: "ch", ш: "sh", щ: "sh", ъ: "'",
  ы: "i", ь: "", э: "e", ю: "yu", я: "ya", ў: "o'", қ: "q", ғ: "g'", ҳ: "h",
};

/** Apostroflarni birxillashtiradi va kichik harfga o'tkazadi. Uzunlik saqlanadi. */
export function normalizeText(s: string): string {
  return s.toLowerCase().replace(APOSTROPHES, "'");
}

/** O'zbek kirillini lotinga o'giradi (lotin kalit so'zlar kirill matnda ham topilishi uchun). */
export function transliterate(s: string): string {
  let out = "";
  for (const ch of s) out += CYR_MAP[ch] ?? ch;
  return out;
}

function hasCyrillic(s: string): boolean {
  return /[Ѐ-ӿ]/.test(s);
}

function patternToRegex(rule: RiskRule, pattern: string): RegExp | null {
  if (rule.matcherType === "regex") {
    const compiled = compileSafeRegex(pattern);
    return compiled.ok ? compiled.regex : null;
  }
  const norm = normalizeText(pattern.trim());
  if (!norm) return null;
  const body = escapeRegex(norm).replace(/\s+/g, "\\s+");
  const source = rule.matcherType === "keyword" ? `(?<![\\p{L}\\p{N}])${body}(?![\\p{L}\\p{N}])` : body;
  try {
    return new RegExp(source, "iu");
  } catch {
    return null;
  }
}

function snippetAround(text: string, index: number, length: number): string {
  const start = Math.max(0, index - 30);
  const end = Math.min(text.length, index + length + 30);
  const piece = text.slice(start, end).replace(/\s+/g, " ").trim();
  return `${start > 0 ? "…" : ""}${piece}${end < text.length ? "…" : ""}`;
}

export interface MatchHit {
  snippet: string;
  matched: string;
}

/** Bitta qoidani matnga qo'llaydi. Noto'g'ri qoida xato tashlamaydi — `invalid: true` qaytaradi. */
export function matchRule(rule: RiskRule, original: string): { hit: MatchHit | null; invalid: boolean } {
  const norm = normalizeText(original);
  const variants: { text: string; display: string }[] = [{ text: norm, display: original }];
  if (hasCyrillic(norm)) {
    const tr = transliterate(norm);
    variants.push({ text: tr, display: tr });
  }
  let validPatterns = 0;
  for (const pattern of rule.patterns) {
    const regex = patternToRegex(rule, pattern);
    if (!regex) continue;
    validPatterns += 1;
    for (const v of variants) {
      regex.lastIndex = 0;
      const m = regex.exec(v.text);
      if (m && m[0].length > 0) {
        return { hit: { snippet: snippetAround(v.display, m.index, m[0].length), matched: m[0] }, invalid: false };
      }
    }
  }
  return { hit: null, invalid: validPatterns === 0 };
}

const SEVERITY_ORDER: Record<Severity, number> = { info: 0, caution: 1, high: 2 };

export function topSeverity(findings: Finding[]): Severity | undefined {
  let best: Severity | undefined;
  for (const f of findings) if (!best || SEVERITY_ORDER[f.severity] > SEVERITY_ORDER[best]) best = f.severity;
  return best;
}

export function ruleApplies(rule: RiskRule, target: "text" | "url", scenarioId?: string): boolean {
  if (!rule.enabled) return false;
  if (rule.appliesTo !== "both" && rule.appliesTo !== target) return false;
  if (scenarioId && rule.scenarioIds.length > 0 && !rule.scenarioIds.includes(scenarioId)) return false;
  return true;
}

export function runRules(text: string, rules: RiskRule[], target: "text" | "url", scenarioId?: string): { findings: Finding[]; skipped: string[] } {
  const findings: Finding[] = [];
  const skipped: string[] = [];
  const ordered = [...rules].sort((a, b) => b.priority - a.priority || a.title.localeCompare(b.title));
  for (const rule of ordered) {
    if (!ruleApplies(rule, target, scenarioId)) continue;
    const { hit, invalid } = matchRule(rule, text);
    if (invalid) {
      skipped.push(rule.title);
      continue;
    }
    if (hit) {
      findings.push({
        ruleId: rule.id,
        title: rule.title,
        severity: rule.severity,
        snippet: hit.snippet,
        reason: rule.reason,
        advice: rule.advice,
        sourceId: rule.sourceId,
      });
    }
  }
  return { findings, skipped };
}

export interface AnalyzeOptions {
  scenarioId?: string;
  kind?: AnalysisResult["kind"];
  sourceLabel?: string;
}

/** Xabar matnini izohli qoidalar bilan tekshiradi. Tarmoqqa hech narsa yuborilmaydi. */
export function analyzeText(input: string, rules: RiskRule[], opts: AnalyzeOptions = {}): AnalysisResult {
  const raw = typeof input === "string" ? input : "";
  const text = sanitizeText(raw, MAX_TEXT);
  const base = {
    kind: opts.kind ?? ("message" as const),
    details: opts.sourceLabel ? [{ label: "Manba", value: opts.sourceLabel }] : [],
    generatedAt: new Date().toISOString(),
    engineVersion: ENGINE_VERSION,
  };
  if (text.trim().length < 3) {
    return {
      ...base,
      state: "insufficient",
      findings: [],
      inputsChecked: [],
      limitations: ["Tekshirish uchun matn yetarli emas. Xabarni to‘liq kiriting."],
    };
  }
  const { findings, skipped } = runRules(text, rules, "text", opts.scenarioId);
  const limitations = [LIMITATION_RULES];
  if (findings.length === 0) limitations.push(LIMITATION_NO_FINDINGS);
  if (raw.length > MAX_TEXT) limitations.push(`Matn juda uzun: faqat birinchi ${MAX_TEXT} ta belgi tekshirildi.`);
  if (skipped.length > 0) limitations.push(`Noto‘g‘ri sozlangan qoidalar o‘tkazib yuborildi: ${skipped.join(", ")}.`);
  return {
    ...base,
    state: findings.length > 0 ? "findings" : "no-findings",
    level: topSeverity(findings),
    findings,
    inputsChecked: [`Matn (${text.length} belgi)`],
    limitations,
  };
}
