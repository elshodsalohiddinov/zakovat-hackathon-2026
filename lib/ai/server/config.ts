import "server-only";

// 28.11.2026 da shu kalit bilan sinaldi: gemini-2.5-* yangi foydalanuvchilarga yopilgan (404), 3.5-flash-lite ~0.7 s.
export const DEFAULT_MODEL = "gemini-3.5-flash-lite";

export interface AiConfig {
  /** Kalit mavjudmi (qiymati hech qachon qaytarilmaydi). */
  configured: boolean;
  /** Shu muhitda AI endpointlari ochiqmi. */
  enabled: boolean;
  model: string;
  env: "development" | "production" | "test";
  reason?: "no_key" | "disabled";
}

/** Model nomini xavfsiz ko'rinishga keltiradi (faqat harf, raqam, nuqta, chiziqcha). */
export function sanitizeModel(raw: string | undefined): string {
  const v = (raw ?? "").trim();
  return /^[a-z0-9][a-z0-9.\-]{2,60}$/i.test(v) ? v : DEFAULT_MODEL;
}

export function readAiConfig(): AiConfig {
  const key = process.env.GEMINI_API_KEY ?? "";
  const configured = key.trim().length >= 20;
  const env = (process.env.NODE_ENV ?? "development") as AiConfig["env"];
  // Production'da (deploy) haqiqiy autentifikatsiya va bardoshli kvota bo'lmaguncha sukut bo'yicha YOPIQ.
  const allowedHere = env !== "production" || process.env.GEMINI_ENABLED_IN_PRODUCTION === "true";
  const enabled = configured && allowedHere;
  return {
    configured,
    enabled,
    model: sanitizeModel(process.env.GEMINI_MODEL),
    env,
    reason: !configured ? "no_key" : !allowedHere ? "disabled" : undefined,
  };
}

/** Faqat serverda: kalit qiymati. Hech qachon log/response ga qo'shilmaydi. */
export function apiKey(): string {
  return (process.env.GEMINI_API_KEY ?? "").trim();
}
