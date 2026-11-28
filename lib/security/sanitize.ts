// Kiritilgan matn va fayllar uchun xavfsizlik yordamchilari. Hech narsa bajarilmaydi yoki tarmoqqa yuborilmaydi.

export const MAX_TEXT = 5000;
export const MAX_FILE_BYTES = 15 * 1024 * 1024;
export const MAX_FILE_LABEL = "15 MB";
export const ALLOWED_MIME = ["image/png", "image/jpeg", "image/webp", "application/pdf"] as const;
const ALLOWED_EXT = ["png", "jpg", "jpeg", "webp", "pdf"];

const CONTROL_CHARS = new RegExp("[\\u0000-\\u0008\\u000B\\u000C\\u000E-\\u001F\\u007F]", "g");

export function sanitizeText(input: unknown, max: number = MAX_TEXT): string {
  if (typeof input !== "string") return "";
  return input.replace(CONTROL_CHARS, "").slice(0, max);
}

export function newId(prefix = ""): string {
  const core =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  return prefix ? `${prefix}_${core}` : core;
}

export function nowIso(): string {
  return new Date().toISOString();
}

export function safeFileName(name: string): string {
  const cleaned = sanitizeText(name, 120)
    .replace(/[\\/:*?"<>|]+/g, "_")
    .trim();
  return cleaned || "fayl";
}

/** Fayl nomi, MIME va hajmini tekshiradi. Xato bo'lsa o'zbekcha sabab qaytaradi. */
export function validateFileMeta(name: string, type: string, size: number): string | null {
  const ext = name.includes(".") ? name.split(".").pop()!.toLowerCase() : "";
  if (ext === "heic" || ext === "heif" || type === "image/heic" || type === "image/heif")
    return "HEIC (iPhone) formati brauzerda qo‘llab-quvvatlanmaydi. Telefoningizda rasmni JPG sifatida saqlang yoki skrinshot oling.";
  if (!ALLOWED_EXT.includes(ext)) return "Bu fayl turi qabul qilinmaydi. PNG, JPG, WebP yoki PDF yuklang.";
  if (!(ALLOWED_MIME as readonly string[]).includes(type)) return "Fayl turi (MIME) mos emas. PNG, JPG, WebP yoki PDF yuklang.";
  if (size <= 0) return "Fayl bo‘sh.";
  if (size > MAX_FILE_BYTES) return `Fayl juda katta (${(size / 1024 / 1024).toFixed(1)} MB). Eng ko‘pi 15 MB. Rasmni kichraytiring yoki skrinshot oling.`;
  return null;
}

/** Faylning birinchi baytlariga qarab haqiqiy turini aniqlaydi. */
export function sniffBytes(head: Uint8Array): string | null {
  const b = head;
  if (b.length >= 4 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "image/png";
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b.length >= 12 && b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50)
    return "image/webp";
  if (b.length >= 4 && b[0] === 0x25 && b[1] === 0x50 && b[2] === 0x44 && b[3] === 0x46) return "application/pdf";
  return null;
}

export async function validateFile(file: File): Promise<string | null> {
  const metaError = validateFileMeta(file.name, file.type, file.size);
  if (metaError) return metaError;
  const head = new Uint8Array(await file.slice(0, 16).arrayBuffer());
  const real = sniffBytes(head);
  if (!real) return "Fayl ichki tuzilishi rasm yoki PDF ga o‘xshamaydi.";
  if (real !== file.type) return "Fayl kengaytmasi uning haqiqiy turiga mos kelmaydi.";
  return null;
}

export type SafeRegex = { ok: true; regex: RegExp } | { ok: false; error: string };

/** Admin kiritgan regexni cheklangan holda kompilyatsiya qiladi. Xato bo'lsa sayt yiqilmaydi. */
export function compileSafeRegex(pattern: string): SafeRegex {
  if (!pattern.trim()) return { ok: false, error: "Ifoda bo‘sh." };
  if (pattern.length > 200) return { ok: false, error: "Ifoda juda uzun (eng ko‘pi 200 belgi)." };
  // Ichma-ich takrorlash (masalan (a+)+) juda sekin ishlashi mumkin.
  if (/\([^)]*[+*][^)]*\)\s*[+*{]/.test(pattern)) return { ok: false, error: "Ichma-ich takrorlash (masalan, (a+)+) ruxsat etilmaydi." };
  try {
    return { ok: true, regex: new RegExp(pattern, "giu") };
  } catch {
    return { ok: false, error: "Regex sintaksisi noto‘g‘ri." };
  }
}

export function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
