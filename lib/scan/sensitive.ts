// Havoladagi maxfiy qismlarni (token, parol, OTP, sessiya, kalit) aniqlash va ko'rsatish uchun maskalash.
// Maqsad: maxfiy qiymat AI, tashqi provayder, saqlangan qayd yoki PDF ga tushmasin.

const SENSITIVE_KEY =
  /^(?:token|access_?token|id_?token|refresh_?token|auth|authorization|bearer|password|passwd|pass|pwd|parol|otp|pin|cvv|cvc|cvv2|code|sms_?code|session|sessionid|session_?id|sid|ssid|jsessionid|phpsessid|reset|reset_?token|reset_?key|api_?key|apikey|key|secret|client_?secret|signature|sig|jwt|card|card_?number|pan|hash|nonce|ticket|magic|login_?token)$/i;

const JWT_LIKE = /\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{4,}/;
const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/;
const CARD = /\b(?:\d[ -]?){15,18}\d\b/;
const PHONE = /(?:\+?998|\b8)[ -]?\(?\d{2}\)?[ -]?\d{3}[ -]?\d{2}[ -]?\d{2}\b/;

export const MASK = "•••";

/** Uzun tasodifiy ko'rinishdagi qiymat (token, hash, havola kaliti)? */
export function looksLikeSecretValue(v: string): boolean {
  if (JWT_LIKE.test(v)) return true;
  if (v.length < 20) return false;
  const hasDigit = /\d/.test(v);
  const hasAlpha = /[a-z]/i.test(v);
  return hasDigit && hasAlpha && /^[A-Za-z0-9_\-.~+/=%]+$/.test(v);
}

function safeDecode(v: string): string {
  try {
    return decodeURIComponent(v);
  } catch {
    return v;
  }
}

export interface SensitiveReport {
  sensitive: boolean;
  /** Faqat parametr NOMLARI (qiymatlar hech qachon qaytarilmaydi). */
  keys: string[];
  kinds: ("param" | "userinfo" | "token-value" | "path-token" | "email" | "card" | "phone" | "fragment")[];
}

function fragmentParams(hash: string): URLSearchParams | null {
  const h = hash.replace(/^#/, "");
  return h.includes("=") ? new URLSearchParams(h) : null;
}

/** Havolada maxfiy ma'lumot bo'lishi mumkinligini aniqlaydi. */
export function detectSensitive(url: URL): SensitiveReport {
  const keys = new Set<string>();
  const kinds = new Set<SensitiveReport["kinds"][number]>();
  if (url.username || url.password) kinds.add("userinfo");
  const check = (params: URLSearchParams, where: "param" | "fragment") => {
    for (const [k, v] of params) {
      if (SENSITIVE_KEY.test(k)) {
        keys.add(k.slice(0, 40));
        kinds.add(where);
      } else if (looksLikeSecretValue(v)) {
        keys.add(k.slice(0, 40));
        kinds.add("token-value");
      }
    }
  };
  check(url.searchParams, "param");
  const frag = fragmentParams(url.hash);
  if (frag) check(frag, "fragment");
  else if (looksLikeSecretValue(url.hash.slice(1))) kinds.add("fragment");
  for (const seg of url.pathname.split("/")) {
    if (looksLikeSecretValue(safeDecode(seg)) && !/\.(?:html?|php|aspx?|jsp|js|css|png|jpe?g|webp|gif|svg|pdf)$/i.test(seg)) kinds.add("path-token");
  }
  const whole = safeDecode(`${url.pathname}${url.search}${url.hash}`);
  if (EMAIL.test(whole)) kinds.add("email");
  if (CARD.test(whole)) kinds.add("card");
  if (PHONE.test(whole)) kinds.add("phone");
  return { sensitive: kinds.size > 0, keys: [...keys], kinds: [...kinds] };
}

function maskParams(params: URLSearchParams): string {
  const parts: string[] = [];
  for (const [k, v] of params) {
    const secret = SENSITIVE_KEY.test(k) || looksLikeSecretValue(v) || EMAIL.test(safeDecode(v)) || CARD.test(v) || PHONE.test(v);
    parts.push(`${encodeURIComponent(k)}=${secret ? MASK : encodeURIComponent(v).slice(0, 80)}`);
  }
  return parts.join("&");
}

/**
 * Ekranda, saqlangan qaydda va PDF da ko'rsatish uchun xavfsiz ko'rinish.
 * Host va oddiy yo'l saqlanadi; login, token, parol, OTP va shu kabi qiymatlar «•••» bilan almashtiriladi.
 */
export function maskUrl(url: URL, hostForDisplay = url.host): string {
  const userinfo = url.username || url.password ? `${MASK}@` : "";
  const path = url.pathname
    .split("/")
    .map((seg) => (looksLikeSecretValue(safeDecode(seg)) || EMAIL.test(safeDecode(seg)) ? MASK : seg))
    .join("/");
  const query = url.search ? `?${maskParams(url.searchParams)}` : "";
  let hash = "";
  if (url.hash) {
    const frag = fragmentParams(url.hash);
    hash = frag ? `#${maskParams(frag)}` : looksLikeSecretValue(url.hash.slice(1)) ? `#${MASK}` : url.hash.slice(0, 80);
  }
  return `${url.protocol}//${userinfo}${hostForDisplay}${path}${query}${hash}`.slice(0, 600);
}
