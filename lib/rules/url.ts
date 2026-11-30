import type { AnalysisResult, Finding, RiskRule, ScanInputType, ScanMeta } from "@/types/domain";
import { ENGINE_VERSION, runRules, topSeverity } from "@/lib/rules/engine";
import { sanitizeText } from "@/lib/security/sanitize";
import {
  HOST_CLASS_LABEL,
  MAX_URL_CHARS,
  classifyHost,
  hostToUnicode,
  isEncodedIp,
  isIpv4,
  isIpv6,
  looksLikeWebAddress,
  normalizeUrlInput,
  type NormalizeNotes,
} from "@/lib/scan/url-normalize";
import { detectSensitive, maskUrl } from "@/lib/scan/sensitive";
import { classifyQr, extractUrls, parseWifi, redactQrPayload } from "@/lib/scan/qr-payload";
import { LIMITATION_EXTERNAL_NOT_CHECKED, URL_RULES_VERSION, computeOverall } from "@/lib/scan/overall";

export { classifyQr } from "@/lib/scan/qr-payload";
export type { QrPayloadKind } from "@/lib/scan/qr-payload";

export const LIMITATION_URL = LIMITATION_EXTERNAL_NOT_CHECKED;
export const LIMITATION_NO_FETCH = "Havola ochilmadi va unga so‘rov yuborilmadi.";
export const LIMITATION_HTTPS = "HTTPS faqat ulanish shifrlanganini bildiradi — sayt xavfsiz yoki halol ekanining kafolati emas.";
export const LIMITATION_BEHAVIOR = "Sahifa kodi, yo‘naltirishlar, kamera/mikrofon so‘rovlari va zararli dastur turi tekshirilmadi — buning uchun izolyatsiyalangan tahlil kerak.";

const REDIRECT_KEYS = ["url", "redirect", "redirect_uri", "redirect_url", "next", "goto", "return", "returnurl", "return_url", "r", "u", "target", "dest", "destination", "continue", "link", "to", "out"];
const BRAND_TOKENS = ["payme", "click", "uzum", "humo", "uzcard", "paynet", "bank", "gov", "olx", "telegram", "instagram", "uzpost", "express24"];
const SECOND_LEVEL = new Set(["com", "gov", "org", "net", "edu", "co", "ac"]);
const LURE_WORDS = /(?:verify|verification|confirm|tasdiqla|bloklan|blocked|suspend|urgent|shoshilinch|bonus|yutuq|sovrin|prize|gift|giveaway|account-?update|secure-?login)/i;
const EXEC_EXT = "apk|exe|scr|bat|msi|jar|vbs|cmd|ps1|dmg|pkg|appx|msix|xapk";
const FILE_EXT_SEGMENT = /\.(?:js|css|html?|php|aspx?|jsp|png|jpe?g|gif|svg|webp|ico|pdf|json|xml|txt|map|zip|apk|exe)$/i;

/** Matn havolaga o'xshaydimi? (sxema yoki domen ko'rinishi) */
export function looksLikeUrl(raw: string): boolean {
  return looksLikeWebAddress(raw.trim());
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
  const n = normalizeUrlInput(raw);
  if (!n.ok) return null;
  const u = n.url;
  return {
    href: n.trimmed,
    scheme: u.protocol.replace(":", ""),
    hostname: u.hostname,
    port: u.port,
    path: `${u.pathname}${u.search}${u.hash}`,
    hasUserInfo: Boolean(u.username || u.password),
    search: u.searchParams,
  };
}

/** Ro'yxatdan o'tgan asosiy domen — TAXMINIY (to'liq public suffix ro'yxati emas; egalikni isbotlamaydi). */
export function registrableDomain(host: string): string {
  const labels = host.toLowerCase().replace(/\.$/, "").split(".");
  if (labels.length <= 2) return labels.join(".");
  const n = SECOND_LEVEL.has(labels[labels.length - 2]) ? 3 : 2;
  return labels.slice(-n).join(".");
}

function f(ruleId: string, title: string, severity: Finding["severity"], reason: string, advice: string, snippet?: string): Finding {
  return { ruleId, title, severity, reason, advice, snippet };
}

const GENERIC_ADVICE = "Manzilni rasmiy manbadan o‘zingiz yozib kiring. Havola orqali karta yoki kod ma’lumotini kiritmang.";

function safeDecode(v: string): string {
  try {
    return decodeURIComponent(v);
  } catch {
    return v;
  }
}

/** Qiymat ichida (2 qatlamgacha dekodlab) boshqa sayt manzili bormi? */
function nestedUrl(value: string): boolean {
  let v = value;
  for (let i = 0; i < 3; i += 1) {
    if (/^\s*(https?:\/\/|\/\/|www\.)/i.test(v) || /https?:\/\//i.test(v)) return true;
    const next = safeDecode(v);
    if (next === v) break;
    v = next;
  }
  return false;
}

/** Bitta yorliqda lotin va kirill (yoki yunon) harflari aralashganmi — o'xshatish (homoglyph) belgisi. */
function mixedScriptLabel(label: string): boolean {
  const lat = /[a-z]/i.test(label);
  const cyr = /[Ѐ-ӿ]/.test(label);
  const grk = /[Ͱ-Ͽ]/.test(label);
  return [lat, cyr, grk].filter(Boolean).length >= 2;
}

/** Havola yozilishidagi tuzilish belgilari. Har bir belgi = aniq dalil (ruleId), takrorlarsiz. */
export function structuralFindings(u: URL, original: string, notes: NormalizeNotes): Finding[] {
  const out: Finding[] = [];
  const host = u.hostname.toLowerCase();
  const unicodeHost = hostToUnicode(host);
  const labels = host.replace(/\.$/, "").split(".");
  const scheme = u.protocol.replace(":", "");
  const reg = registrableDomain(host);

  if (notes.hiddenChars > 0) {
    out.push(f("url-hidden-chars", "Ko‘rinmas yoki yo‘nalishni o‘zgartiruvchi belgilar", "high", `Manzil ichida ${notes.hiddenChars} ta ko‘rinmas belgi bor. Ular ekranda boshqa manzilni ko‘rsatish uchun ishlatilishi mumkin.`, "Havolani ochmang. Saytni rasmiy manzilini o‘zingiz yozib oching."));
  }
  if (scheme !== "https" && scheme !== "http") {
    out.push(f("url-scheme", "Noodatiy sxema", "caution", `Havola «${scheme}://» bilan boshlanadi. Oddiy saytlar https:// dan foydalanadi; bu ilova yoki boshqa protokolni ochishi mumkin.`, GENERIC_ADVICE, `${scheme}://`));
  } else if (scheme === "http") {
    out.push(f("url-http", "Shifrlanmagan ulanish (http)", "caution", "Manzil https emas, http bilan boshlanadi. Bunday sahifaga kiritilgan ma’lumot himoyalanmaydi.", GENERIC_ADVICE, "http://"));
  }
  if (u.username || u.password) {
    const fake = safeDecode(u.username).slice(0, 60);
    out.push(
      f(
        "url-userinfo",
        "Manzil ichida «@» belgisi bor",
        "high",
        `«@» dan oldingi «${fake || "…"}» — sayt nomi emas. Brauzer aslida «${host}» saytini ochadi. Bu usul manzilni tanish saytga o‘xshatish uchun ishlatiladi.`,
        GENERIC_ADVICE,
        "@",
      ),
    );
  }
  const hostClass = classifyHost(host);
  if (isEncodedIp(notes.rawHost, host)) {
    out.push(f("url-ip-encoded", "IP-manzil yashirin shaklda yozilgan", "high", `«${notes.rawHost.slice(0, 40)}» aslida ${host} IP-manzili. Raqamni bunday yozish manzilni yashirish uchun ishlatiladi.`, GENERIC_ADVICE, notes.rawHost.slice(0, 60)));
  } else if ((isIpv4(host) || isIpv6(host)) && !hostClass) {
    out.push(f("url-ip", "Domen o‘rniga IP-manzil", "caution", "Sayt nomi o‘rniga raqamli IP-manzil yozilgan. Rasmiy xizmatlar odatda domen nomidan foydalanadi. Bu yolg‘iz o‘zi zararli ekanini isbotlamaydi.", GENERIC_ADVICE, host));
  }
  if (hostClass) {
    out.push(
      f(
        "url-local",
        "Ichki (lokal) manzil",
        hostClass === "metadata" ? "high" : "caution",
        `Manzil internetdagi sayt emas: ${HOST_CLASS_LABEL[hostClass]}. Xabar yoki QR’da bunday havola kelishi g‘alati; tashqi tekshiruvga yuborilmaydi.`,
        GENERIC_ADVICE,
        host,
      ),
    );
  }
  if (u.port && !["80", "443"].includes(u.port)) {
    out.push(f("url-port", "Noodatiy port", "caution", `Manzilda :${u.port} porti ko‘rsatilgan. Oddiy saytlarda port yozilmaydi.`, GENERIC_ADVICE, `:${u.port}`));
  }
  const unicodeLabels = unicodeHost.split(".");
  const idn = labels.some((l) => l.startsWith("xn--"));
  if (unicodeLabels.some(mixedScriptLabel)) {
    out.push(f("url-mixed-script", "Domen nomida turli alifbo harflari aralash", "high", `Ko‘rinishi «${unicodeHost}», lekin haqiqiy yozilishi «${host}». Bir xil ko‘rinadigan boshqa alifbo harflari (lotin «a» va kirill «а») tanish sayt nomini soxtalashtirish uchun ishlatiladi.`, GENERIC_ADVICE, host));
  } else if (idn) {
    out.push(f("url-punycode", "Lotin bo‘lmagan yoki maxsus kodlangan domen", "caution", `Ko‘rinishi «${unicodeHost}», texnik yozilishi «${host}». Boshqa alifbodagi nom o‘zi xavf emas, lekin tanish sayt nomiga o‘xshatilgan bo‘lishi mumkin.`, GENERIC_ADVICE, host));
  }
  if (labels.length >= 5) {
    out.push(f("url-subdomains", "Juda ko‘p subdomen", "caution", `Manzil ${labels.length} qismdan iborat. Asosiy domen (taxminan) — «${reg}».`, GENERIC_ADVICE, host));
  }
  const brand = BRAND_TOKENS.find((t) => host.includes(t) && !reg.includes(t));
  if (brand && !hostClass && !isIpv4(host)) {
    out.push(f("url-brand-elsewhere", "Tanish nom boshqa domen ichida", "caution", `Manzilda «${brand}» so‘zi bor, lekin asosiy domen (taxminan) «${reg}». Tanish nom subdomen yoki boshqa qismga qo‘yilgan bo‘lishi mumkin.`, "Xizmatning rasmiy manzilini o‘zingiz tekshiring va shu havola orqali to‘lov qilmang.", host));
  }
  const pathDomain = u.pathname
    .split("/")
    .map(safeDecode)
    .find((seg) => /^(?:www\.)?(?:[a-z0-9-]+\.)+[a-z]{2,24}$/i.test(seg) && !FILE_EXT_SEGMENT.test(seg) && (seg.toLowerCase().startsWith("www.") || BRAND_TOKENS.some((t) => seg.toLowerCase().includes(t))));
  if (pathDomain) {
    out.push(f("url-domain-in-path", "Sayt nomiga o‘xshash matn manzil yo‘lida", "caution", `Yo‘lda «${pathDomain.slice(0, 60)}» yozilgan, lekin haqiqiy sayt — «${host}». Yo‘ldagi nom faqat bezak; u boshqa saytga tegishli ekanini ko‘rsatmaydi.`, GENERIC_ADVICE, pathDomain.slice(0, 60)));
  }
  if ((host.match(/-/g) ?? []).length >= 3) {
    out.push(f("url-hyphens", "Domen nomida ko‘p chiziqcha", "info", "Ko‘p chiziqchali uzun nomlar ba’zan tanish brend nomiga o‘xshatish uchun ishlatiladi.", GENERIC_ADVICE, host));
  }
  let redirect: string | null = null;
  for (const [k, v] of u.searchParams) {
    if (nestedUrl(v)) {
      redirect = k;
      break;
    }
  }
  const pathNested = !redirect && /(?:https?:\/\/|https?%3a%2f%2f)/i.test(u.pathname);
  if (redirect || pathNested) {
    const known = redirect && REDIRECT_KEYS.includes(redirect.toLowerCase());
    out.push(
      f(
        "url-redirect",
        "Havola ichida boshqa havola bor",
        "caution",
        redirect
          ? `«${redirect.slice(0, 30)}=» parametrida boshqa sayt manzili bor${known ? " (yo‘naltirish parametri)" : ""}. Haqiqiy manzil oxirida boshqa joy bo‘lishi mumkin; biz uni ochmadik.`
          : "Manzil yo‘lining ichida boshqa sayt manzili bor. Oxirida qaysi saytga olib borishi noma’lum; biz uni ochmadik.",
        "Havola orqali o‘tmang; kerakli saytni o‘zingiz oching.",
        redirect ? `${redirect.slice(0, 30)}=…` : undefined,
      ),
    );
  }
  if (/%25[0-9a-f]{2}/i.test(original) || notes.rawHost.includes("%")) {
    out.push(f("url-encoding", "Ko‘p qatlamli yoki g‘alati kodlash", "info", "Manzilda «%» bilan bir necha marta kodlangan belgilar bor. Bu haqiqiy manzilni o‘qishni qiyinlashtiradi.", GENERIC_ADVICE));
  }
  if (notes.backslashes) {
    out.push(f("url-backslash", "Manzilda teskari chiziq «\\»", "caution", "Brauzerlar «\\» ni «/» deb o‘qiydi. Bu manzilni ko‘zga boshqacha ko‘rsatish uchun ishlatilishi mumkin.", GENERIC_ADVICE, "\\"));
  }
  if (host.endsWith(".")) {
    out.push(f("url-trailing-dot", "Domen oxirida nuqta", "info", "Domen nomi nuqta bilan tugaydi. Bu odatiy emas va ba’zan filtrlarni chetlab o‘tish uchun ishlatiladi.", GENERIC_ADVICE, host));
  }
  const fileName = safeDecode(u.pathname.split("/").pop() ?? "");
  const exec = new RegExp(`\\.(${EXEC_EXT})$`, "i").exec(fileName);
  if (exec) {
    const double = new RegExp(`\\.(pdf|docx?|xlsx?|jpe?g|png|txt|mp4|mp3|zip)\\.(${EXEC_EXT})$`, "i").test(fileName);
    out.push(
      f(
        "url-file",
        double ? "Ikki kengaytmali dastur fayli" : "Havola dastur fayliga olib boradi",
        "high",
        double ? `«${fileName.slice(-40)}» hujjatga o‘xshatilgan, lekin aslida .${exec[1]} dastur fayli.` : `Manzil .${exec[1]} dastur fayli bilan tugaydi. Bunday faylni o‘rnatish qurilmangizni begona boshqaruviga berishi mumkin.`,
        "Faylni yuklamang va o‘rnatmang. Ilovalarni faqat rasmiy do‘kondan oling.",
        fileName.slice(-40),
      ),
    );
  }
  const visible = safeDecode(`${host}${u.pathname}`);
  const lure = LURE_WORDS.exec(visible);
  if (lure) {
    out.push(f("url-lure-words", "Manzilda shoshiltiruvchi so‘z", "info", `Manzilda «${lure[0]}» so‘zi bor. Bu so‘z o‘zi xavf emas, lekin aldov sahifalarida ko‘p uchraydi.`, GENERIC_ADVICE, lure[0]));
  }
  if (original.length > 200) {
    out.push(f("url-long", "Juda uzun manzil", "info", "Manzil 200 belgidan uzun. Uzun manzilda haqiqiy sayt nomini ko‘rish qiyinlashadi.", GENERIC_ADVICE));
  }
  return out;
}

function base(kind: "url" | "qr") {
  return { kind, generatedAt: new Date().toISOString(), engineVersion: ENGINE_VERSION };
}

function meta(partial: Partial<ScanMeta> & Pick<ScanMeta, "inputType" | "safeDisplay" | "overall">): ScanMeta {
  return { sensitive: false, sensitiveKeys: [], external: { status: "not_requested" }, rulesVersion: URL_RULES_VERSION, ...partial };
}

const SEV_ORDER = { high: 0, caution: 1, info: 2 } as const;
const bySeverity = (a: Finding, b: Finding) => SEV_ORDER[a.severity] - SEV_ORDER[b.severity];

/** javascript:, data: kabi xavfli sxemalar — ochilsa kod bajarishi yoki sahifani soxtalashtirishi mumkin. */
function dangerousSchemeResult(scheme: string, text: string, kind: "url" | "qr"): AnalysisResult {
  const shown = `${scheme}:…`;
  return {
    ...base(kind),
    state: "findings",
    level: "high",
    findings: [
      f(
        "url-dangerous-scheme",
        `Xavfli sxema: «${scheme}:»`,
        "high",
        scheme === "javascript" || scheme === "vbscript" ? "Bu oddiy sayt manzili emas — ochilsa brauzerda kod bajarishi mumkin." : `«${scheme}:» bilan boshlanadigan manzil oddiy sayt emas; u fayl, ichki sahifa, ilova yoki yashirin mazmunni ochishi mumkin.`,
        "Bu havolani ochmang va nusxalab brauzerga qo‘ymang.",
        text.slice(0, 60),
      ),
    ],
    details: [
      { label: "Tur", value: "Xavfli sxema (havola emas)" },
      { label: "To‘liq matn", value: text.slice(0, 300) },
    ],
    inputsChecked: ["Havola matni"],
    limitations: [LIMITATION_NO_FETCH, "Mazmun bajarilmadi va ochilmadi; tashqi bazaga yuborilmaydi."],
    scan: meta({ inputType: kind === "qr" ? "qr-url" : "url", safeDisplay: shown, overall: "suspicious" }),
  };
}

const NOT_URL_TEXT: Record<string, string> = {
  empty: "Havola kiritilmagan.",
  too_long: `Manzil juda uzun (${MAX_URL_CHARS} belgidan ortiq). Bunday matn tahlil qilinmaydi.`,
  not_url: "Bu matn havola ko‘rinishida emas. Manzilni to‘liq kiriting (masalan, https://sayt.uz/sahifa).",
  non_web_scheme: "Bu sayt manzili emas (telefon, e-mail yoki boshqa tur). QR bo‘lsa, «QR rasm» bo‘limidan foydalaning.",
};

/** Havolani tuzilishi va qoidalar bo'yicha tekshiradi. Sayt obro'sini TEKSHIRMAYDI va saytni OCHMAYDI. */
export function analyzeUrl(raw: string, rules: RiskRule[], opts: { scenarioId?: string; kind?: "url" | "qr"; inputType?: ScanInputType } = {}): AnalysisResult {
  const kind = opts.kind ?? "url";
  const inputType = opts.inputType ?? (kind === "qr" ? "qr-url" : "url");
  const n = normalizeUrlInput(typeof raw === "string" ? raw : "");
  if (!n.ok && n.reason === "dangerous_scheme") return dangerousSchemeResult(n.scheme ?? "?", sanitizeText(n.trimmed, 300), kind);
  if (!n.ok) {
    const shown = sanitizeText(n.trimmed, 300);
    return {
      ...base(kind),
      state: "insufficient",
      findings: [],
      details: shown ? [{ label: "Kiritilgan matn", value: shown }] : [],
      inputsChecked: [],
      limitations: [NOT_URL_TEXT[n.reason] ?? NOT_URL_TEXT.not_url],
      scan: meta({ inputType, safeDisplay: shown, overall: "invalid" }),
    };
  }
  const u = n.url;
  const sens = detectSensitive(u);
  const structural = structuralFindings(u, n.trimmed, n.notes);
  if (sens.sensitive) {
    structural.push(
      f(
        "url-sensitive",
        "Havolada maxfiy ma’lumot bo‘lishi mumkin",
        "caution",
        `Havolada ${sens.keys.length ? `«${sens.keys.slice(0, 4).join("», «")}» kabi parametr(lar)` : "token, login yoki shaxsiy ma’lumotga o‘xshash qism"} bor. Bunday havola sizning akkauntingizga kirish kalitini o‘z ichiga olishi mumkin.`,
        "Bu havolani boshqalarga yubormang. Maxfiy qismlar ekranda va saqlashda yashirildi; tashqi tekshiruvga to‘liq havola yuborilmaydi.",
      ),
    );
  }
  const masked = maskUrl(u);
  // Qoidalar (qisqartirgich va h.k.) maskalangan matnda ishlaydi — token qiymati snippetga tushmasin.
  const { findings: ruleFindings, skipped } = runRules(masked, rules, "url", opts.scenarioId);
  const findings = [...structural, ...ruleFindings.filter((r) => !structural.some((s) => s.ruleId === r.ruleId))].sort(bySeverity);
  const host = u.hostname;
  const unicodeHost = hostToUnicode(host);
  const limitations = [LIMITATION_URL, LIMITATION_NO_FETCH];
  if (findings.some((x) => x.ruleId === "url-shortener")) limitations.push("Qisqa havolaning yakuniy manzili aniqlanmadi: biz uni ochmadik.");
  if (u.protocol === "https:") limitations.push(LIMITATION_HTTPS);
  limitations.push(LIMITATION_BEHAVIOR);
  if (findings.length === 0) limitations.push("Belgi topilmagani sayt xavfsiz degani emas.");
  if (skipped.length > 0) limitations.push(`Noto‘g‘ri sozlangan qoidalar o‘tkazib yuborildi: ${skipped.join(", ")}.`);
  const details = [
    { label: "Tur", value: "Havola" },
    { label: "To‘liq matn", value: masked },
    { label: "Sxema", value: u.protocol.replace(":", "") },
    { label: "Sayt nomi (hostname)", value: host },
    ...(unicodeHost !== host ? [{ label: "Ko‘rinishi (Unicode)", value: unicodeHost }] : []),
    { label: "Asosiy domen (taxminiy)", value: registrableDomain(host) },
    { label: "Obro‘ tekshiruvi", value: "Reputatsiya API bilan tasdiqlanmagan" },
  ];
  return {
    ...base(kind),
    state: findings.length > 0 ? "findings" : "no-findings",
    level: topSeverity(findings),
    findings,
    details,
    inputsChecked: ["Havola matni"],
    limitations,
    scan: meta({
      inputType,
      safeDisplay: masked,
      host,
      hostUnicode: unicodeHost,
      sensitive: sens.sensitive,
      sensitiveKeys: sens.keys,
      overall: computeOverall(findings, undefined),
      external: { status: classifyHost(host) ? "blocked_private" : "not_requested" },
    }),
  };
}

/** QR ichidan o'qilgan matnni tekshiradi: havola bo'lsa havola sifatida, aks holda turi bo'yicha tushuntiradi. */
export function analyzeQrContent(content: string, rules: RiskRule[], scenarioId?: string): AnalysisResult {
  const text = typeof content === "string" ? content.trim().slice(0, 4000) : "";
  if (!text) {
    return { ...base("qr"), state: "insufficient", findings: [], details: [], inputsChecked: [], limitations: ["QR ichidan matn o‘qilmadi."], scan: meta({ inputType: "qr-other", safeDisplay: "", overall: "invalid" }) };
  }
  const c = classifyQr(text);
  if (c.kind === "url") return analyzeUrl(text, rules, { scenarioId, kind: "qr", inputType: "qr-url" });
  const safe = sanitizeText(redactQrPayload(text), 2000);
  if (c.kind === "wifi") {
    const w = parseWifi(text);
    const findings: Finding[] = [];
    if (w && (w.security === "NOPASS" || (!w.hasPassword && w.security !== "WPA" && w.security !== "WPA2"))) {
      findings.push(f("qr-wifi-open", "Parolsiz (ochiq) Wi-Fi tarmog‘i", "caution", "Ochiq tarmoqda boshqalar trafikni kuzatishi yoki soxta tarmoq yaratishi mumkin.", "Bunday tarmoqda bank ilovasi va to‘lovdan foydalanmang."));
    } else if (w?.security === "WEP") {
      findings.push(f("qr-wifi-wep", "Eskirgan WEP himoyasi", "caution", "WEP himoyasi bir necha daqiqada buziladi.", "Bunday tarmoqda bank ilovasi va to‘lovdan foydalanmang."));
    }
    if (w?.hidden) findings.push(f("qr-wifi-hidden", "Yashirin tarmoq", "info", "Tarmoq nomi ro‘yxatda ko‘rinmaydi. Bu o‘zi xavf emas.", "Tarmoq kimga tegishli ekanini joy egasidan so‘rang."));
    return {
      ...base("qr"),
      state: findings.length ? "findings" : "no-findings",
      level: topSeverity(findings),
      findings,
      details: [
        { label: "Tur", value: c.label },
        { label: "Tarmoq nomi", value: w?.ssid || "—" },
        { label: "Himoya turi", value: w?.security ?? "noma’lum" },
        { label: "Parol", value: w?.hasPassword ? "bor (yashirildi)" : "yo‘q" },
      ],
      inputsChecked: ["QR ichidagi matn"],
      limitations: [`QR ichida URL emas: ${c.label.toLowerCase()}. ${c.note}`, "Wi-Fi paroli ekranda, saqlashda va AI’ga yuborishda yashiriladi.", "QR rasmining ko‘rinishi uning xavfsizligini isbotlamaydi."],
      scan: meta({ inputType: "qr-wifi", safeDisplay: safe, sensitive: Boolean(w?.hasPassword), overall: computeOverall(findings, undefined) }),
    };
  }
  const urls = extractUrls(text);
  let urlSensitive = false;
  const maskedUrls = urls.map((x) => {
    const n = normalizeUrlInput(x);
    if (!n.ok) return sanitizeText(x, 200);
    if (detectSensitive(n.url).sensitive) urlSensitive = true;
    return maskUrl(n.url);
  });
  // Matn ichidagi havolalardagi tokenlar ham saqlanadigan ko'rinishda yashiriladi.
  const safeText = urls.reduce((acc, u, i) => acc.split(u).join(maskedUrls[i]), safe);
  // Qoidalar maskalangan matnda ishlaydi — topilgan parcha (snippet) ichiga token tushmaydi.
  const { findings } = runRules(safeText, rules, "text", scenarioId);
  const limitations = [c.kind === "text" ? "QR ichida URL emas, matn mavjud." : `QR ichida URL emas: ${c.label.toLowerCase()}. ${c.note}`, "QR rasmining ko‘rinishi uning xavfsizligini isbotlamaydi."];
  if (urls.length) limitations.push("Matn ichidagi havolalar avtomatik tekshirilmadi — har birini alohida tekshiring.");
  return {
    ...base("qr"),
    state: findings.length > 0 ? "findings" : "no-findings",
    level: topSeverity(findings),
    findings,
    details: [
      { label: "Tur", value: c.label },
      { label: "QR ichidagi matn", value: safeText },
    ],
    inputsChecked: ["QR ichidagi matn"],
    limitations,
    scan: meta({ inputType: c.kind === "text" ? "qr-text" : "qr-other", safeDisplay: safeText, sensitive: urlSensitive, overall: urls.length && computeOverall(findings, undefined) !== "suspicious" ? "unknown" : computeOverall(findings, undefined), extractedUrls: maskedUrls }),
  };
}
