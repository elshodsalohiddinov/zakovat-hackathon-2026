import type { AnalysisResult, Finding, RiskRule } from "@/types/domain";
import { ENGINE_VERSION, runRules, topSeverity } from "@/lib/rules/engine";
import { sanitizeText } from "@/lib/security/sanitize";

export const LIMITATION_URL = "Sayt obro‘si tashqi manba bilan tekshirilmagan. Bu yerda faqat manzilning yozilishidagi belgilar ko‘rsatiladi.";
export const LIMITATION_NO_FETCH = "Havola ochilmadi va unga so‘rov yuborilmadi.";

/** Matn havolaga o'xshaydimi? (sxema yoki domen ko'rinishi) */
export function looksLikeUrl(raw: string): boolean {
  const s = raw.trim();
  if (!s || /\s/.test(s)) return false;
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(s)) return true;
  return /^(?:[^\s/@:]+@)?(?:[\p{L}\p{N}-]+\.)+[\p{L}]{2,}(?::\d+)?(?:[/?#].*)?$/u.test(s);
}

export interface ParsedUrl {
  href: string;
  scheme: string;
  hostname: string;
  port: string;
  path: string;
  hasUserInfo: boolean;
}

/** Havolani faqat matn sifatida tahlil qiladi. Hech qachon ochmaydi va fetch qilmaydi. */
export function parseUrlSafe(raw: string): ParsedUrl | null {
  const s = sanitizeText(raw, 2000).trim();
  if (!looksLikeUrl(s)) return null;
  const withScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(s) ? s : `https://${s}`;
  try {
    const u = new URL(withScheme);
    if (!u.hostname) return null;
    return {
      href: s,
      scheme: u.protocol.replace(":", ""),
      hostname: u.hostname,
      port: u.port,
      path: `${u.pathname}${u.search}${u.hash}`,
      hasUserInfo: Boolean(u.username || u.password),
    };
  } catch {
    return null;
  }
}

function f(ruleId: string, title: string, severity: Finding["severity"], reason: string, advice: string, snippet?: string): Finding {
  return { ruleId, title, severity, reason, advice, snippet };
}

const GENERIC_ADVICE = "Manzilni rasmiy manbadan o‘zingiz yozib kiring. Havola orqali karta yoki kod ma’lumotini kiritmang.";

export function structuralFindings(p: ParsedUrl, original: string): Finding[] {
  const out: Finding[] = [];
  const host = p.hostname.toLowerCase();
  const labels = host.split(".");
  if (p.scheme !== "https" && p.scheme !== "http") {
    out.push(f("url-scheme", "Noodatiy sxema", "caution", `Havola «${p.scheme}://» bilan boshlanadi. Oddiy saytlar https:// dan foydalanadi.`, GENERIC_ADVICE, `${p.scheme}://`));
  } else if (p.scheme === "http") {
    out.push(f("url-http", "Shifrlanmagan ulanish (http)", "caution", "Manzil https emas, http bilan boshlanadi. Bunday sahifaga kiritilgan ma’lumot himoyalanmaydi.", GENERIC_ADVICE, "http://"));
  }
  if (p.hasUserInfo) {
    out.push(f("url-userinfo", "Manzil ichida «@» belgisi bor", "high", "«@» dan oldingi qism haqiqiy sayt nomi emas. Bu usul manzilni tanish saytga o‘xshatib ko‘rsatish uchun ishlatilishi mumkin.", GENERIC_ADVICE, "@"));
  }
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host) || host.includes(":")) {
    out.push(f("url-ip", "Domen o‘rniga IP-manzil", "high", "Sayt nomi o‘rniga raqamli IP-manzil yozilgan. Rasmiy xizmatlar odatda domen nomidan foydalanadi.", GENERIC_ADVICE, host));
  }
  if (p.port && !["80", "443"].includes(p.port)) {
    out.push(f("url-port", "Noodatiy port", "caution", `Manzilda :${p.port} porti ko‘rsatilgan. Oddiy saytlarda port yozilmaydi.`, GENERIC_ADVICE, `:${p.port}`));
  }
  if (labels.some((l) => l.startsWith("xn--")) || /[^\u0000-\u007F]/.test(original)) {
    out.push(f("url-punycode", "Lotin bo‘lmagan yoki maxsus kodlangan belgilar", "caution", "Domen nomida boshqa alifbo belgilari bor. Ular tanish sayt nomiga o‘xshab ko‘rinishi mumkin.", GENERIC_ADVICE, host));
  }
  if (labels.length >= 5) {
    out.push(f("url-subdomains", "Juda ko‘p subdomen", "caution", `Manzil ${labels.length} qismdan iborat. Haqiqiy domen — oxirgi ikki qism: «${labels.slice(-2).join(".")}».`, GENERIC_ADVICE, host));
  }
  if ((host.match(/-/g) ?? []).length >= 3) {
    out.push(f("url-hyphens", "Domen nomida ko‘p chiziqcha", "info", "Ko‘p chiziqchali uzun nomlar ba’zan tanish brend nomiga o‘xshatish uchun ishlatiladi.", GENERIC_ADVICE, host));
  }
  if (/\.(apk|exe|scr|bat|msi)(\?|#|$)/i.test(p.path)) {
    out.push(f("url-file", "Havola dastur fayliga olib boradi", "high", "Manzil .apk yoki boshqa dastur fayli bilan tugaydi. Bunday faylni o‘rnatish qurilmangizni begona boshqaruviga berishi mumkin.", "Faylni yuklamang va o‘rnatmang. Ilovalarni faqat rasmiy do‘kondan oling.", p.path.slice(-40)));
  }
  if (original.length > 200) {
    out.push(f("url-long", "Juda uzun manzil", "info", "Manzil 200 belgidan uzun. Uzun manzilda haqiqiy sayt nomini ko‘rish qiyinlashadi.", GENERIC_ADVICE));
  }
  return out;
}

/** Havolani tuzilishi va qoidalar bo'yicha tekshiradi. Sayt obro'sini TEKSHIRMAYDI. */
export function analyzeUrl(raw: string, rules: RiskRule[], opts: { scenarioId?: string; kind?: "url" | "qr" } = {}): AnalysisResult {
  const base = { kind: opts.kind ?? ("url" as const), generatedAt: new Date().toISOString(), engineVersion: ENGINE_VERSION };
  const text = sanitizeText(raw, 2000).trim();
  if (!text) {
    return { ...base, state: "insufficient", findings: [], details: [], inputsChecked: [], limitations: ["Havola kiritilmagan."] };
  }
  const parsed = parseUrlSafe(text);
  if (!parsed) {
    return {
      ...base,
      state: "insufficient",
      findings: [],
      details: [{ label: "Kiritilgan matn", value: text.slice(0, 300) }],
      inputsChecked: [],
      limitations: ["Bu matn havola ko‘rinishida emas. Manzilni to‘liq kiriting (masalan, https://sayt.uz/sahifa)."],
    };
  }
  const structural = structuralFindings(parsed, text);
  const { findings: ruleFindings, skipped } = runRules(text, rules, "url", opts.scenarioId);
  const findings = [...structural, ...ruleFindings];
  const limitations = [LIMITATION_URL, LIMITATION_NO_FETCH];
  if (findings.length === 0) limitations.push("Belgi topilmagani sayt xavfsiz degani emas.");
  if (skipped.length > 0) limitations.push(`Noto‘g‘ri sozlangan qoidalar o‘tkazib yuborildi: ${skipped.join(", ")}.`);
  return {
    ...base,
    state: findings.length > 0 ? "findings" : "no-findings",
    level: topSeverity(findings),
    findings,
    details: [
      { label: "Tur", value: "Havola" },
      { label: "To‘liq matn", value: text },
      { label: "Sxema", value: parsed.scheme },
      { label: "Sayt nomi (hostname)", value: parsed.hostname },
      { label: "Yo‘l", value: parsed.path || "/" },
      { label: "Obro‘ tekshiruvi", value: "Reputatsiya API bilan tasdiqlanmagan" },
    ],
    inputsChecked: ["Havola matni"],
    limitations,
  };
}

/** QR ichidan o'qilgan matnni tekshiradi: havola bo'lsa havola sifatida, aks holda oddiy matn sifatida. */
export function analyzeQrContent(content: string, rules: RiskRule[], scenarioId?: string): AnalysisResult {
  const text = sanitizeText(content, 2000).trim();
  if (!text) {
    return {
      kind: "qr",
      state: "insufficient",
      findings: [],
      details: [],
      inputsChecked: [],
      limitations: ["QR ichidan matn o‘qilmadi."],
      generatedAt: new Date().toISOString(),
      engineVersion: ENGINE_VERSION,
    };
  }
  if (looksLikeUrl(text) && parseUrlSafe(text)) return analyzeUrl(text, rules, { scenarioId, kind: "qr" });
  return {
    kind: "qr",
    state: "no-findings",
    findings: [],
    details: [
      { label: "Tur", value: "Matn" },
      { label: "QR ichidagi matn", value: text },
    ],
    inputsChecked: ["QR ichidagi matn"],
    limitations: ["QR ichida URL emas, matn mavjud.", "QR rasmining ko‘rinishi uning xavfsizligini isbotlamaydi."],
    generatedAt: new Date().toISOString(),
    engineVersion: ENGINE_VERSION,
  };
}
