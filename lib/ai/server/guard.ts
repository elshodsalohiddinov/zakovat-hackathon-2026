import "server-only";
import type { AiErrorCode, AiResponse } from "@/lib/ai/schemas";
import { AI_ERROR_TEXT } from "@/lib/ai/schemas";

// Eslatma: bu limiter bitta Node jarayoni xotirasida ishlaydi. Lokal development va bitta serverli
// namoyish uchun yetarli; serverless/ko'p instansli deployda global kafolat EMAS — u yerda bardoshli
// KV/Redis va autentifikatsiya kerak (shuning uchun production'da AI sukut bo'yicha yopiq).

interface Bucket {
  minute: number[];
  dayStart: number;
  dayCount: number;
}

const buckets = new Map<string, Bucket>();
let inFlight = 0;

export const AI_PRIVATE_HEADERS = {
  "Cache-Control": "private, no-store, max-age=0",
  Pragma: "no-cache",
  "X-AI-Data-Retention": "none",
  "X-Content-Type-Options": "nosniff",
} as const;

export const RATE = { perMinute: 6, perDay: 80, concurrent: 2 } as const;

export function clientKey(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return (fwd || req.headers.get("x-real-ip") || "local").slice(0, 64);
}

/** true = ruxsat; aks holda kutish soniyalari. */
export function takeToken(key: string, now = Date.now()): true | number {
  const b = buckets.get(key) ?? { minute: [], dayStart: now, dayCount: 0 };
  if (now - b.dayStart > 86_400_000) {
    b.dayStart = now;
    b.dayCount = 0;
  }
  b.minute = b.minute.filter((t) => now - t < 60_000);
  if (b.dayCount >= RATE.perDay) {
    buckets.set(key, b);
    return Math.ceil((b.dayStart + 86_400_000 - now) / 1000);
  }
  if (b.minute.length >= RATE.perMinute) {
    buckets.set(key, b);
    return Math.max(1, Math.ceil((b.minute[0] + 60_000 - now) / 1000));
  }
  b.minute.push(now);
  b.dayCount += 1;
  buckets.set(key, b);
  return true;
}

export function resetRateLimits(): void {
  buckets.clear();
  inFlight = 0;
}

export function acquireSlot(): boolean {
  if (inFlight >= RATE.concurrent) return false;
  inFlight += 1;
  return true;
}

export function releaseSlot(): void {
  inFlight = Math.max(0, inFlight - 1);
}

/** Faqat shu saytning o'zidan kelgan brauzer so'rovlari (CSRF va begona saytdan chaqirishga qarshi). */
export function sameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  if (!origin || !host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export const STATUS: Record<AiErrorCode, number> = {
  disabled: 503,
  no_key: 503,
  invalid_key: 502,
  permission: 502,
  quota: 429,
  rate_limited: 429,
  timeout: 504,
  model_not_found: 502,
  bad_output: 502,
  blocked: 422,
  provider: 502,
  bad_request: 400,
  too_large: 413,
  forbidden_origin: 403,
  network: 502,
};

export function fail(code: AiErrorCode, retryAfter?: number): Response {
  const body: AiResponse<never> = { ok: false, code, message: AI_ERROR_TEXT[code], ...(retryAfter ? { retryAfter } : {}) };
  return Response.json(body, {
    status: STATUS[code],
    headers: { ...AI_PRIVATE_HEADERS, ...(retryAfter ? { "Retry-After": String(retryAfter) } : {}) },
  });
}

/** Tanani o'lcham chegarasi bilan o'qiydi (Content-Length ga ishonmasdan). */
export async function readJson(req: Request, maxBytes: number): Promise<{ ok: true; value: unknown } | { ok: false; code: AiErrorCode }> {
  const declared = Number(req.headers.get("content-length") ?? "0");
  if (declared > maxBytes) return { ok: false, code: "too_large" };
  if (!(req.headers.get("content-type") ?? "").includes("application/json")) return { ok: false, code: "bad_request" };
  const text = await req.text();
  if (text.length > maxBytes) return { ok: false, code: "too_large" };
  try {
    return { ok: true, value: JSON.parse(text) };
  } catch {
    return { ok: false, code: "bad_request" };
  }
}
