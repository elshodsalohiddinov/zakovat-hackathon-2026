// Gemini'ga yuborishdan OLDIN brauzerda (va serverda qayta) qo'llanadigan shaxsiy ma'lumot maskalash.
// Maqsad: karta, telefon, e-mail, pasport, uzun ID va havoladagi tokenlar tashqi xizmatga ketmasin.

export interface RedactionHit {
  kind: "karta" | "telefon" | "email" | "pasport" | "raqam" | "iban" | "token";
  count: number;
}

export interface RedactionResult {
  text: string;
  hits: RedactionHit[];
}

const RULES: { kind: RedactionHit["kind"]; re: RegExp; mask: string }[] = [
  { kind: "email", re: /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, mask: "[EMAIL]" },
  { kind: "iban", re: /\b[A-Z]{2}\d{2}(?:[ ]?[A-Z0-9]{4}){3,7}\b/g, mask: "[HISOB]" },
  // 13–19 xonali karta raqami (bo'shliq yoki chiziqcha bilan)
  { kind: "karta", re: /\b(?:\d[ -]?){12,18}\d\b/g, mask: "[KARTA]" },
  // +998 90 123 45 67, 90-123-45-67, 8 (90) 1234567 va h.k.
  { kind: "telefon", re: /(?:\+?\d{1,3}[ -]?)?\(?\d{2,3}\)?[ -]?\d{3}[ -]?\d{2}[ -]?\d{2}\b/g, mask: "[TELEFON]" },
  // O'zbekiston pasporti: AA1234567
  { kind: "pasport", re: /\b[A-Z]{2}\s?\d{7}\b/g, mask: "[PASPORT]" },
  // Qolgan 8+ xonali raqamlar (hisob, ID, JSHSHIR)
  { kind: "raqam", re: /\b\d{8,}\b/g, mask: "[RAQAM]" },
];

/** Matndagi shaxsiy ma'lumotlarni belgili o'rinbosarlar bilan almashtiradi. Ikkinchi marta qo'llash xavfsiz. */
export function redactText(input: string): RedactionResult {
  let text = input;
  const hits: RedactionHit[] = [];
  text = text.replace(/https?:\/\/[^\s<>"']+/gi, (u) => {
    const clean = sanitizeUrlForAi(u);
    if (clean !== u) bump(hits, "token");
    return clean;
  });
  for (const r of RULES) {
    text = text.replace(r.re, () => {
      bump(hits, r.kind);
      return r.mask;
    });
  }
  return { text, hits };
}

function bump(hits: RedactionHit[], kind: RedactionHit["kind"]) {
  const h = hits.find((x) => x.kind === kind);
  if (h) h.count += 1;
  else hits.push({ kind, count: 1 });
}

/**
 * Havolani AI uchun tozalaydi: login/parol (user:pass@), so'rov qiymatlari va #fragment olib tashlanadi,
 * parametr NOMLARI qoladi (masalan ?token=… → ?token=[…]). Havola ochilmaydi.
 */
export function sanitizeUrlForAi(raw: string): string {
  const trimmed = raw.trim();
  let u: URL;
  try {
    u = new URL(/^[a-z][a-z0-9+.-]*:/i.test(trimmed) ? trimmed : `http://${trimmed}`);
  } catch {
    return trimmed.slice(0, 300);
  }
  if (u.protocol !== "http:" && u.protocol !== "https:") return `${u.protocol}[…]`;
  const params = [...u.searchParams.keys()].slice(0, 12).map((k) => `${encodeURIComponent(k.slice(0, 40))}=[…]`);
  const path = u.pathname
    .split("/")
    .map((seg) => (seg.length > 24 || /\d{6,}/.test(seg) ? "[…]" : seg))
    .join("/");
  const userinfo = u.username || u.password ? "[login]@" : "";
  return `${u.protocol}//${userinfo}${u.host}${path}${params.length ? `?${params.join("&")}` : ""}`.slice(0, 400);
}

export const HIT_LABEL: Record<RedactionHit["kind"], string> = {
  karta: "karta raqami",
  telefon: "telefon",
  email: "e-mail",
  pasport: "pasport",
  raqam: "uzun raqam",
  iban: "hisob raqami",
  token: "havoladagi parametr",
};

/** Foydalanuvchi ismi va boshqa nozik qiymatlarni [ISM] kabi o'rinbosar bilan almashtirish va keyin qaytarish. */
export function withPlaceholders(text: string, values: Record<string, string>): string {
  let out = text;
  for (const [ph, v] of Object.entries(values)) {
    const value = v.trim();
    if (value.length >= 2) out = out.split(value).join(ph);
  }
  return out;
}

export function fillPlaceholders(text: string, values: Record<string, string>): string {
  let out = text;
  for (const [ph, v] of Object.entries(values)) out = out.split(ph).join(v.trim() || ph);
  return out;
}
