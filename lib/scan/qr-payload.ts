// QR ichidagi matn turini aniqlash. Taxmin qilinmaydi: noma'lum tur = oddiy matn.
// Wi-Fi paroli darhol yashiriladi va ekranda, saqlashda, AI'da ko'rsatilmaydi.

import { looksLikeWebAddress, normalizeUrlInput } from "@/lib/scan/url-normalize";
import { MASK } from "@/lib/scan/sensitive";

export type QrPayloadKind = "url" | "tel" | "wifi" | "email" | "sms" | "contact" | "geo" | "text";

export interface QrClass {
  kind: QrPayloadKind;
  label: string;
  note: string;
}

export interface WifiInfo {
  ssid: string;
  security: string;
  hidden: boolean;
  hasPassword: boolean;
}

/** WIFI:T:WPA;S:nom;P:parol;H:false;; — «\;» kabi ekranlangan belgilarni hisobga oladi. */
export function parseWifi(text: string): WifiInfo | null {
  if (!/^WIFI:[A-Z]{1,3}:/i.test(text.trim())) return null;
  const body = text.trim().slice(5);
  const fields: Record<string, string> = {};
  let key = "";
  let value = "";
  let inValue = false;
  for (let i = 0; i < body.length; i += 1) {
    const ch = body[i];
    if (ch === "\\" && i + 1 < body.length) {
      if (inValue) value += body[i + 1];
      i += 1;
    } else if (!inValue && ch === ":") {
      inValue = true;
    } else if (inValue && ch === ";") {
      if (key) fields[key.toUpperCase()] = value;
      key = "";
      value = "";
      inValue = false;
    } else if (inValue) {
      value += ch;
    } else {
      key += ch;
    }
  }
  if (key && inValue) fields[key.toUpperCase()] = value;
  return {
    ssid: (fields.S ?? "").slice(0, 64),
    security: (fields.T ?? "").toUpperCase().slice(0, 12) || "noma’lum",
    hidden: /^true$/i.test(fields.H ?? ""),
    hasPassword: Boolean(fields.P),
  };
}

/** Wi-Fi parolini (P:...) maskalaydi; boshqa turdagi matn o'zgarmaydi. */
export function redactQrPayload(text: string): string {
  if (!/^WIFI:/i.test(text.trim())) return text;
  // Global: SSID ichida «\;P:» bo'lsa ham haqiqiy parol albatta yashiriladi (ortiqcha maskalash xavfsizroq).
  return text.replace(/(^WIFI:|;)(P:)((?:\\.|[^;\\])*)/gi, (_m, pre: string, p: string, pass: string) => `${pre}${p}${pass ? MASK : ""}`);
}

export function classifyQr(text: string): QrClass {
  const t = text.trim();
  if (/^tel:/i.test(t)) return { kind: "tel", label: "Telefon raqami", note: "QR ichida telefon raqami bor. Qo‘ng‘iroq qilishdan oldin raqam kimga tegishli ekanini tekshiring." };
  if (/^WIFI:[A-Z]{1,3}:/i.test(t)) return { kind: "wifi", label: "Wi-Fi ulanish ma’lumoti", note: "QR Wi-Fi tarmog‘iga ulanish uchun. Notanish joydagi tarmoqda bank ilovasidan foydalanmang." };
  if (/^(mailto:|MATMSG:)/i.test(t)) return { kind: "email", label: "E-mail", note: "QR e-mail yozish uchun. Xatda shaxsiy ma’lumot yubormang." };
  if (/^(smsto:|sms:)/i.test(t)) return { kind: "sms", label: "SMS yuborish", note: "QR SMS yuborishni taklif qiladi. Pullik qisqa raqamlarga SMS yubormang." };
  if (/^(BEGIN:VCARD|MECARD:)/i.test(t)) return { kind: "contact", label: "Kontakt kartasi", note: "QR ichida kontakt ma’lumoti bor." };
  if (/^geo:/i.test(t)) return { kind: "geo", label: "Joylashuv", note: "QR xaritadagi joyni ko‘rsatadi." };
  const n = normalizeUrlInput(t);
  if (n.ok || n.reason === "dangerous_scheme") return { kind: "url", label: "Havola", note: "" };
  return { kind: "text", label: "Matn", note: "QR ichida URL emas, matn mavjud." };
}

/** Matn ichidagi havolalarni ajratadi (ochmasdan). Ko'pi bilan 5 ta, takrorlarsiz. */
export function extractUrls(text: string, limit = 5): string[] {
  const found = new Set<string>();
  const re = /(?:https?:\/\/|www\.)[^\s<>"'«»]+/gi;
  for (const m of text.matchAll(re)) {
    const u = m[0].replace(/[).,;:!?»]+$/, "");
    if (looksLikeWebAddress(u) || /^https?:\/\//i.test(u)) found.add(u.slice(0, 2048));
    if (found.size >= limit) break;
  }
  return [...found];
}
