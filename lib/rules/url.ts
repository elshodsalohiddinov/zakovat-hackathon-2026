import type { AnalysisResult, Finding, RiskRule } from "@/types/domain";
import { ENGINE_VERSION, runRules, topSeverity } from "@/lib/rules/engine";
import { sanitizeText } from "@/lib/security/sanitize";

export const LIMITATION_URL = "Sayt obro‘si tashqi manba bilan tekshirilmagan. Bu yerda faqat manzilning yozilishidagi belgilar ko‘rsatiladi.";
export const LIMITATION_NO_FETCH = "Havola ochilmadi va unga so‘rov yuborilmadi.";
export const LIMITATION_HTTPS = "HTTPS faqat ulanish shifrlanganini bildiradi — sayt xavfsiz yoki halol ekanining kafolati emas.";

const DANGEROUS_SCHEME = /^\s*(javascript|data|vbscript|file|chrome|about|blob|intent)\s*:/i;
const REDIRECT_KEYS = ["url", "redirect", "redirect_uri", "redirect_url", "next", "goto", "return", "returnurl", "return_url", "r", "u", "target", "dest", "destination", "continue"];
const BRAND_TOKENS = ["payme", "click", "uzum", "humo", "uzcard", "paynet", "bank", "gov", "olx", "telegram", "instagram", "uzpost", "express24"];
const SECOND_LEVEL = new Set(["com", "gov", "org", "net", "edu", "co", "ac"]);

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
  search: URLSearchParams;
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
      search: u.searchParams,
    };
  } catch {
    return null;
  }
}

/** Ro'yxatdan o'tgan asosiy domen (taxminiy): example.com, my.gov.uz */
export function registrableDomain(host: string): string {
  const labels = host.toLowerCase().split(".");
  if (labels.length <= 2) return labels.join(".");
  const n = SECOND_LEVEL.has(labels[labels.length - 2]) ? 3 : 2;
  return labels.slice(-n).join(".");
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
  if (host === "localhost" || /^(10\.|127\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(host)) {
    out.push(f("url-local", "Ichki (lokal) manzil", "caution", "Manzil internetdagi sayt emas, balki qurilma yoki ichki tarmoqqa ishora qiladi. Xabarda bunday havola kelishi g‘alati.", GENERIC_ADVICE, host));
  }
  if (p.port && !["80", "443"].includes(p.port)) {
    out.push(f("url-port", "Noodatiy port", "caution", `Manzilda :${p.port} porti ko‘rsatilgan. Oddiy saytlarda port yozilmaydi.`, GENERIC_ADVICE, `:${p.port}`));
  }
  const hasCyr = /[Ѐ-ӿ]/.test(host);
  const hasLat = /[a-z]/.test(host.replace(/xn--/g, ""));
  if (hasCyr && hasLat) {
    out.push(f("url-mixed-script", "Domen nomida lotin va kirill harflari aralash", "high", "Bir xil ko‘rinadigan, lekin boshqa alifbodagi harflar (masalan, lotin «a» va kirill «а») tanish sayt nomini soxtalashtirish uchun ishlatiladi.", GENERIC_ADVICE, host));
  } else if (labels.some((l) => l.startsWith("xn--")) || /[^\u0000-\u007F]/.test(host)) {
    out.push(f("url-punycode", "Lotin bo‘lmagan yoki maxsus kodlangan belgilar", "caution", "Domen nomida boshqa alifbo belgilari bor. Ular tanish sayt nomiga o‘xshab ko‘rinishi mumkin.", GENERIC_ADVICE, host));
  }
  if (labels.length >= 5) {
    out.push(f("url-subdomains", "Juda ko‘p subdomen", "caution", `Manzil ${labels.length} qismdan iborat. Asosiy domen — «${registrableDomain(host)}».`, GENERIC_ADVICE, host));
  }
  const reg = registrableDomain(host);
  const brand = BRAND_TOKENS.find((t) => host.includes(t) && !reg.includes(t));
  if (brand) {
    out.push(f("url-brand-elsewhere", "Tanish nom boshqa domen ichida", "caution", `Manzilda «${brand}» so‘zi bor, lekin asosiy domen «${reg}». Tanish nom subdomen yoki boshqa qismga qo‘yilgan bo‘lishi mumkin.`, "Xizmatning rasmiy manzilini o‘zingiz tekshiring va shu havola orqali to‘lov qilmang.", host));
  }
  if ((host.match(/-/g) ?? []).length >= 3) {
    out.push(f("url-hyphens", "Domen nomida ko‘p chiziqcha", "info", "Ko‘p chiziqchali uzun nomlar ba’zan tanish brend nomiga o‘xshatish uchun ishlatiladi.", GENERIC_ADVICE, host));
  }
  const redirectKey = REDIRECT_KEYS.find((k) => {
    const v = p.search.get(k);
    return v !== null && /^(https?:\/\/|\/\/|www\.)/i.test(v.trim());
  });
  if (redirectKey) {
    out.push(f("url-redirect", "Boshqa saytga yo‘naltirish parametri", "caution", `Manzildagi «${redirectKey}=» parametri boshqa saytga yo‘naltirishi mumkin. Haqiqiy manzil oxirida boshqa joy bo‘lishi mumkin.`, "Havola orqali o‘tmang; kerakli saytni o‘zingiz oching.", `${redirectKey}=${(p.search.get(redirectKey) ?? "").slice(0, 40)}`));
  }
  if (/\.(apk|exe|scr|bat|msi|jar|vbs|cmd)(\?|#|$)/i.test(p.path)) {
    out.push(f("url-file", "Havola dastur fayliga olib boradi", "high", "Manzil .apk yoki boshqa dastur fayli bilan tugaydi. Bunday faylni o‘rnatish qurilmangizni begona boshqaruviga berishi mumkin.", "Faylni yuklamang va o‘rnatmang. Ilovalarni faqat rasmiy do‘kondan oling.", p.path.slice(-40)));
  }
  if (original.length > 200) {
    out.push(f("url-long", "Juda uzun manzil", "info", "Manzil 200 belgidan uzun. Uzun manzilda haqiqiy sayt nomini ko‘rish qiyinlashadi.", GENERIC_ADVICE));
  }
  return out;
}

function base(kind: "url" | "qr") {
  return { kind, generatedAt: new Date().toISOString(), engineVersion: ENGINE_VERSION };
}

/** javascript:, data: kabi xavfli sxemalar — ochilsa kod bajarishi yoki sahifani soxtalashtirishi mumkin. */
function dangerousScheme(text: string, kind: "url" | "qr"): AnalysisResult | null {
  const m = DANGEROUS_SCHEME.exec(text);
  if (!m) return null;
  const scheme = m[1].toLowerCase();
  return {
    ...base(kind),
    state: "findings",
    level: "high",
    findings: [
      f(
        "url-dangerous-scheme",
        `Xavfli sxema: «${scheme}:»`,
        "high",
        scheme === "javascript" || scheme === "vbscript" ? "Bu oddiy sayt manzili emas — ochilsa brauzerda kod bajarishi mumkin." : `«${scheme}:» bilan boshlanadigan manzil oddiy sayt emas; u fayl, ichki sahifa yoki yashirin mazmunni ochishi mumkin.`,
        "Bu havolani ochmang va nusxalab brauzerga qo‘ymang.",
        text.slice(0, 60),
      ),
    ],
    details: [
      { label: "Tur", value: "Xavfli sxema (havola emas)" },
      { label: "To‘liq matn", value: text.slice(0, 300) },
    ],
    inputsChecked: ["Havola matni"],
    limitations: [LIMITATION_NO_FETCH],
  };
}

/** Havolani tuzilishi va qoidalar bo'yicha tekshiradi. Sayt obro'sini TEKSHIRMAYDI. */
export function analyzeUrl(raw: string, rules: RiskRule[], opts: { scenarioId?: string; kind?: "url" | "qr" } = {}): AnalysisResult {
  const kind = opts.kind ?? "url";
  const text = sanitizeText(raw, 2000).trim();
  if (!text) {
    return { ...base(kind), state: "insufficient", findings: [], details: [], inputsChecked: [], limitations: ["Havola kiritilmagan."] };
  }
  const danger = dangerousScheme(text, kind);
  if (danger) return danger;
  const parsed = parseUrlSafe(text);
  if (!parsed) {
    return {
      ...base(kind),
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
  if (parsed.scheme === "https") limitations.push(LIMITATION_HTTPS);
  if (findings.length === 0) limitations.push("Belgi topilmagani sayt xavfsiz degani emas.");
  if (skipped.length > 0) limitations.push(`Noto‘g‘ri sozlangan qoidalar o‘tkazib yuborildi: ${skipped.join(", ")}.`);
  return {
    ...base(kind),
    state: findings.length > 0 ? "findings" : "no-findings",
    level: topSeverity(findings),
    findings,
    details: [
      { label: "Tur", value: "Havola" },
      { label: "To‘liq matn", value: text },
      { label: "Sxema", value: parsed.scheme },
      { label: "Sayt nomi (hostname)", value: parsed.hostname },
      { label: "Asosiy domen", value: registrableDomain(parsed.hostname) },
      { label: "Yo‘l", value: parsed.path || "/" },
      { label: "Obro‘ tekshiruvi", value: "Reputatsiya API bilan tasdiqlanmagan" },
    ],
    inputsChecked: ["Havola matni"],
    limitations,
  };
}

export type QrPayloadKind = "url" | "tel" | "wifi" | "email" | "sms" | "contact" | "geo" | "text";

export function classifyQr(text: string): { kind: QrPayloadKind; label: string; note: string } {
  const t = text.trim();
  if (/^tel:/i.test(t)) return { kind: "tel", label: "Telefon raqami", note: "QR ichida telefon raqami bor. Qo‘ng‘iroq qilishdan oldin raqam kimga tegishli ekanini tekshiring." };
  if (/^WIFI:(T|S|P|H):/i.test(t)) return { kind: "wifi", label: "Wi-Fi ulanish ma’lumoti", note: "QR Wi-Fi tarmog‘iga ulanish uchun. Notanish joydagi ochiq tarmoqda bank ilovasidan foydalanmang." };
  if (/^(mailto:|MATMSG:)/i.test(t)) return { kind: "email", label: "E-mail", note: "QR e-mail yozish uchun. Xatda shaxsiy ma’lumot yubormang." };
  if (/^(smsto:|sms:)/i.test(t)) return { kind: "sms", label: "SMS yuborish", note: "QR SMS yuborishni taklif qiladi. Pullik qisqa raqamlarga SMS yubormang." };
  if (/^(BEGIN:VCARD|MECARD:)/i.test(t)) return { kind: "contact", label: "Kontakt kartasi", note: "QR ichida kontakt ma’lumoti bor." };
  if (/^geo:/i.test(t)) return { kind: "geo", label: "Joylashuv", note: "QR xaritadagi joyni ko‘rsatadi." };
  if (looksLikeUrl(t) && parseUrlSafe(t)) return { kind: "url", label: "Havola", note: "" };
  return { kind: "text", label: "Matn", note: "QR ichida URL emas, matn mavjud." };
}

/** QR ichidan o'qilgan matnni tekshiradi: havola bo'lsa havola sifatida, aks holda turi bo'yicha tushuntiradi. */
export function analyzeQrContent(content: string, rules: RiskRule[], scenarioId?: string): AnalysisResult {
  const text = sanitizeText(content, 2000).trim();
  if (!text) {
    return { ...base("qr"), state: "insufficient", findings: [], details: [], inputsChecked: [], limitations: ["QR ichidan matn o‘qilmadi."] };
  }
  const danger = dangerousScheme(text, "qr");
  if (danger) return danger;
  const c = classifyQr(text);
  if (c.kind === "url") return analyzeUrl(text, rules, { scenarioId, kind: "qr" });
  const { findings } = runRules(text, rules, "text", scenarioId);
  return {
    ...base("qr"),
    state: findings.length > 0 ? "findings" : "no-findings",
    level: topSeverity(findings),
    findings,
    details: [
      { label: "Tur", value: c.label },
      { label: "QR ichidagi matn", value: text },
    ],
    inputsChecked: ["QR ichidagi matn"],
    limitations: [c.kind === "text" ? "QR ichida URL emas, matn mavjud." : `QR ichida URL emas: ${c.label.toLowerCase()}. ${c.note}`, "QR rasmining ko‘rinishi uning xavfsizligini isbotlamaydi."],
  };
}
