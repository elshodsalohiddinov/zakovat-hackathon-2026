// Havolani FAQAT matn sifatida tahlil qilish uchun normalizatsiya. Hech qachon fetch, navigate yoki preload qilinmaydi.
// WHATWG URL parseridan foydalanadi (brauzer va Node'da bir xil ishlaydi).

export const MAX_URL_CHARS = 2048;

/** Ko'rinmas, boshqaruv va yo'nalishni almashtiruvchi (bidi) belgilar — manzilni ko'zdan yashirish uchun ishlatiladi. */
const HIDDEN_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F­​-‏‪-‮⁠-⁤⁦-⁩﻿]/g;

/** Brauzerda kod bajarishi, fayl/ichki sahifa ochishi yoki ilovani ishga tushirishi mumkin bo'lgan sxemalar. */
export const DANGEROUS_SCHEMES = ["javascript", "vbscript", "data", "file", "blob", "about", "chrome", "chrome-extension", "intent", "view-source", "jar", "ms-msdt", "search-ms", "ms-officecmd"] as const;

/** Havola emas, lekin QR ichida tez-tez uchraydigan, o'z turiga ega sxemalar. */
const NON_WEB_SCHEMES = ["mailto", "tel", "sms", "smsto", "geo", "wifi", "matmsg", "mecard", "begin"] as const;

export type HostClass = "loopback" | "private" | "link-local" | "metadata" | "cgnat" | "unspecified" | "local-name";

export type NormalizeResult =
  | { ok: true; url: URL; trimmed: string; original: string; notes: NormalizeNotes }
  | { ok: false; reason: "empty" | "too_long" | "dangerous_scheme" | "not_url" | "non_web_scheme"; scheme?: string; trimmed: string; notes: NormalizeNotes };

export interface NormalizeNotes {
  hiddenChars: number;
  protocolRelative: boolean;
  backslashes: boolean;
  schemeAdded: boolean;
  /** Foydalanuvchi yozgan host matni (parserdan oldingi). */
  rawHost: string;
}

function emptyNotes(): NormalizeNotes {
  return { hiddenChars: 0, protocolRelative: false, backslashes: false, schemeAdded: false, rawHost: "" };
}

/** «sxema://» yoki «sxema:\» (brauzerlar teskari chiziqni ham «/» deb o'qiydi). */
const HAS_AUTHORITY = /^[a-z][a-z0-9+.-]*:[\\/]{2}/i;

/** Matn sayt manziliga o'xshaydimi (sxema yoki domen ko'rinishi)? */
export function looksLikeWebAddress(s: string): boolean {
  if (!s || /\s/.test(s)) return false;
  if (HAS_AUTHORITY.test(s) || s.startsWith("//")) return true;
  return /^(?:[^\s/@:]+@)?(?:[\p{L}\p{N}-]+\.)+[\p{L}]{2,}\.?(?::\d+)?(?:[/?#\\].*)?$/u.test(s);
}

export function schemeOf(s: string): string | null {
  const m = /^([a-z][a-z0-9+.-]*):/i.exec(s);
  return m ? m[1].toLowerCase() : null;
}

/** Parserdan oldingi host qismi: «sxema://» dan keyin, birinchi / ? # \ gacha, «@» dan keyin, portsiz. */
function rawHostOf(s: string): string {
  const afterScheme = s.replace(/^[a-z][a-z0-9+.-]*:/i, "").replace(/^[/\\]+/, "");
  const authority = afterScheme.split(/[/?#\\]/)[0] ?? "";
  const host = authority.slice(authority.lastIndexOf("@") + 1);
  return host.startsWith("[") ? host.slice(0, host.indexOf("]") + 1) : host.replace(/:\d*$/, "");
}

/**
 * Kiritilgan matnni xavfsiz tahlil uchun URL obyektiga aylantiradi.
 * Natijadagi URL faqat solishtirish uchun — ekranga doim matn sifatida chiqariladi.
 */
export function normalizeUrlInput(input: string): NormalizeResult {
  const notes = emptyNotes();
  const original = typeof input === "string" ? input : "";
  const trimmedRaw = original.trim();
  if (!trimmedRaw) return { ok: false, reason: "empty", trimmed: "", notes };
  if (trimmedRaw.length > MAX_URL_CHARS) return { ok: false, reason: "too_long", trimmed: trimmedRaw.slice(0, 200), notes };
  notes.hiddenChars = (trimmedRaw.match(HIDDEN_CHARS) ?? []).length;
  // Brauzerlar ham URL ichidagi tab/yangi qatorni olib tashlaydi; boshqa yashirin belgilar alohida belgi sifatida qayd etiladi.
  const s = trimmedRaw.replace(HIDDEN_CHARS, "");
  if (!s) return { ok: false, reason: "not_url", trimmed: trimmedRaw, notes };
  const scheme = schemeOf(s);
  if (scheme && (DANGEROUS_SCHEMES as readonly string[]).includes(scheme)) return { ok: false, reason: "dangerous_scheme", scheme, trimmed: s, notes };
  if (scheme && (NON_WEB_SCHEMES as readonly string[]).includes(scheme) && !HAS_AUTHORITY.test(s)) {
    return { ok: false, reason: "non_web_scheme", scheme, trimmed: s, notes };
  }
  if (!looksLikeWebAddress(s)) return { ok: false, reason: "not_url", trimmed: s, notes };
  notes.backslashes = s.includes("\\");
  let candidate = s;
  if (s.startsWith("//")) {
    notes.protocolRelative = true;
    candidate = `https:${s}`;
  } else if (!HAS_AUTHORITY.test(s)) {
    notes.schemeAdded = true;
    candidate = `https://${s}`;
  }
  notes.rawHost = rawHostOf(candidate);
  let url: URL;
  try {
    url = new URL(candidate);
  } catch {
    return { ok: false, reason: "not_url", trimmed: s, notes };
  }
  if (!url.hostname) return { ok: false, reason: "not_url", trimmed: s, notes };
  return { ok: true, url, trimmed: s, original, notes };
}

/* ---------- Punycode (RFC 3492) — faqat ko'rsatish uchun dekodlash ---------- */

const BASE = 36;
const T_MIN = 1;
const T_MAX = 26;
const SKEW = 38;
const DAMP = 700;

function adapt(delta: number, numPoints: number, firstTime: boolean): number {
  let d = firstTime ? Math.floor(delta / DAMP) : delta >> 1;
  d += Math.floor(d / numPoints);
  let k = 0;
  while (d > ((BASE - T_MIN) * T_MAX) >> 1) {
    d = Math.floor(d / (BASE - T_MIN));
    k += BASE;
  }
  return k + Math.floor(((BASE - T_MIN + 1) * d) / (d + SKEW));
}

function basicToDigit(c: number): number {
  if (c >= 48 && c <= 57) return c - 22;
  if (c >= 65 && c <= 90) return c - 65;
  if (c >= 97 && c <= 122) return c - 97;
  return BASE;
}

/** «xn--» siz punycode yorlig'ini Unicode'ga aylantiradi. Xato bo'lsa null. */
export function punycodeDecode(input: string): string | null {
  const out: number[] = [];
  let i = 0;
  let n = 128;
  let bias = 72;
  const basicEnd = input.lastIndexOf("-");
  for (let j = 0; j < Math.max(0, basicEnd); j += 1) {
    if (input.charCodeAt(j) >= 0x80) return null;
    out.push(input.charCodeAt(j));
  }
  for (let idx = basicEnd > 0 ? basicEnd + 1 : 0; idx < input.length; ) {
    const oldi = i;
    let w = 1;
    for (let k = BASE; ; k += BASE) {
      if (idx >= input.length) return null;
      const digit = basicToDigit(input.charCodeAt(idx));
      idx += 1;
      if (digit >= BASE) return null;
      i += digit * w;
      if (i > 0x10ffff * 4) return null;
      const t = k <= bias ? T_MIN : k >= bias + T_MAX ? T_MAX : k - bias;
      if (digit < t) break;
      w *= BASE - t;
    }
    const len = out.length + 1;
    bias = adapt(i - oldi, len, oldi === 0);
    n += Math.floor(i / len);
    i %= len;
    if (n > 0x10ffff) return null;
    out.splice(i, 0, n);
    i += 1;
  }
  try {
    return String.fromCodePoint(...out);
  } catch {
    return null;
  }
}

/** ASCII (punycode) hostni foydalanuvchi ko'radigan Unicode ko'rinishiga o'tkazadi. */
export function hostToUnicode(asciiHost: string): string {
  return asciiHost
    .split(".")
    .map((label) => (label.toLowerCase().startsWith("xn--") ? (punycodeDecode(label.slice(4).toLowerCase()) ?? label) : label))
    .join(".");
}

/* ---------- Host turini aniqlash (SSRF-sezgir manzillar) ---------- */

export function isIpv4(host: string): boolean {
  return /^\d{1,3}(\.\d{1,3}){3}$/.test(host) && host.split(".").every((p) => Number(p) <= 255);
}

export function isIpv6(host: string): boolean {
  return host.startsWith("[") && host.endsWith("]");
}

function ipv4Class(host: string): HostClass | null {
  const [a, b, c, d] = host.split(".").map(Number);
  if (a === 169 && b === 254 && c === 169 && d === 254) return "metadata";
  if (a === 127) return "loopback";
  if (a === 0) return "unspecified";
  if (a === 10 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168)) return "private";
  if (a === 169 && b === 254) return "link-local";
  if (a === 100 && b >= 64 && b <= 127) return "cgnat";
  return null;
}

function ipv6Class(bracketed: string): HostClass | null {
  const h = bracketed.slice(1, -1).toLowerCase();
  if (h === "::1") return "loopback";
  if (h === "::") return "unspecified";
  // IPv4-mapped: WHATWG «::ffff:7f00:1» ko'rinishida yozadi
  const mapped = /^::ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/.exec(h);
  if (mapped) {
    const hi = parseInt(mapped[1], 16);
    const lo = parseInt(mapped[2], 16);
    return ipv4Class(`${hi >> 8}.${hi & 255}.${lo >> 8}.${lo & 255}`);
  }
  if (/^f[cd][0-9a-f]{0,2}:/.test(h)) return h.startsWith("fd00:ec2:") ? "metadata" : "private";
  if (/^fe[89ab][0-9a-f]?:/.test(h)) return "link-local";
  return null;
}

/** Ichki tarmoq, loopback, link-local, bulut metadata yoki lokal nom bo'lsa — turini qaytaradi. */
export function classifyHost(hostname: string): HostClass | null {
  const host = hostname.toLowerCase().replace(/\.$/, "");
  if (isIpv4(host)) return ipv4Class(host);
  if (isIpv6(host)) return ipv6Class(host);
  if (host === "metadata.google.internal" || host === "metadata") return "metadata";
  if (host === "localhost" || host.endsWith(".localhost")) return "loopback";
  if (!host.includes(".") || /\.(local|internal|lan|home\.arpa|intranet|corp)$/.test(host)) return "local-name";
  return null;
}

export const HOST_CLASS_LABEL: Record<HostClass, string> = {
  loopback: "qurilmaning o‘zi (loopback)",
  private: "ichki (xususiy) tarmoq",
  "link-local": "link-local manzil",
  metadata: "bulut serverining ichki metadata manzili",
  cgnat: "provayderning ichki tarmog‘i",
  unspecified: "noaniq (0.0.0.0) manzil",
  "local-name": "lokal tarmoq nomi",
};

/** Host foydalanuvchi yozganidan boshqacha raqamli shaklda kelganmi (0x7f.1, 2130706433, 0177.0.0.1)? */
export function isEncodedIp(rawHost: string, parsedHost: string): boolean {
  if (!isIpv4(parsedHost)) return false;
  return rawHost.toLowerCase().replace(/\.$/, "") !== parsedHost;
}
