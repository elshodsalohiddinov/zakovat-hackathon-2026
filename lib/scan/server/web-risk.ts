import "server-only";
import { z } from "zod";
import type { ExternalCheck } from "@/types/domain";
import { AI_PRIVATE_HEADERS, clientKey, readJson, sameOrigin, takeToken } from "@/lib/ai/server/guard";
import { classifyHost, normalizeUrlInput } from "@/lib/scan/url-normalize";
import { detectSensitive } from "@/lib/scan/sensitive";

// Google Web Risk Lookup API adapteri. Faqat SERVER -> Google so'rovi; tekshirilayotgan saytga HECH QACHON so'rov yuborilmaydi.
// Hujjat: https://docs.cloud.google.com/web-risk/docs/lookup-api (GET v1/uris:search; topilmasa {}).
// Kalit faqat server env'da (WEB_RISK_API_KEY). Kalit yo'q => «ulanmagan», hech qanday chaqiruv yo'q.

export const PROVIDER_NAME = "Google Web Risk";
/** Qat'iy endpoint: foydalanuvchi host yoki URL ni bu yerga bera olmaydi (ochiq proxy emas). */
const ENDPOINT = "https://webrisk.googleapis.com/v1/uris:search";
const THREAT_TYPES = ["MALWARE", "SOCIAL_ENGINEERING", "UNWANTED_SOFTWARE"] as const;
const TIMEOUT_MS = 8000;
const MAX_RESPONSE_BYTES = 16 * 1024;

export function webRiskConfigured(): boolean {
  return (process.env.WEB_RISK_API_KEY ?? "").trim().length >= 20;
}

type FetchLike = (input: string, init: RequestInit) => Promise<Response>;
let fetchImpl: FetchLike | null = null;
/** Testlar uchun: tarmoq chaqiruvini mock bilan almashtirish. */
export function __setWebRiskFetchForTests(f: FetchLike | null): void {
  fetchImpl = f;
}

const ResponseSchema = z.object({
  threat: z
    .object({
      threatTypes: z.array(z.string().max(60)).max(10),
      expireTime: z.string().max(60).optional(),
    })
    .optional(),
});

export const ReputationRequest = z.object({
  consent: z.literal(true),
  url: z.string().trim().min(4).max(2048),
  scope: z.enum(["full", "host"]),
});

async function readCapped(res: Response): Promise<string | null> {
  if (!res.body) return "";
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > MAX_RESPONSE_BYTES) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  return new TextDecoder().decode(Buffer.concat(chunks));
}

function result(status: ExternalCheck["status"], extra: Partial<ExternalCheck> = {}): ExternalCheck {
  return { status, provider: PROVIDER_NAME, checkedAt: new Date().toISOString(), ...extra };
}

/** Bitta URI ni bazada qidiradi. Xatolar «tekshirilmadi» bo'lib qaytadi — hech qachon «xavf yo'q» emas. */
export async function lookupWebRisk(uri: string, scope: "full" | "host", signal?: AbortSignal): Promise<ExternalCheck> {
  const key = (process.env.WEB_RISK_API_KEY ?? "").trim();
  if (key.length < 20) return result("unconfigured", { message: "Tashqi baza ulanmagan." });
  const endpoint = new URL(ENDPOINT);
  endpoint.searchParams.set("uri", uri);
  for (const t of THREAT_TYPES) endpoint.searchParams.append("threatTypes", t);
  const timeout = AbortSignal.timeout(TIMEOUT_MS);
  let res: Response;
  try {
    // Kalit URL'da emas, sarlavhada — loglarga tushmasligi uchun.
    res = await (fetchImpl ?? fetch)(endpoint.toString(), {
      method: "GET",
      headers: { "X-goog-api-key": key, Accept: "application/json" },
      redirect: "error",
      cache: "no-store",
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    });
  } catch (e) {
    const name = (e as { name?: string })?.name ?? "";
    console.warn(`[scan] web-risk: ${name === "TimeoutError" || name === "AbortError" ? "timeout" : "network"}`);
    return result("failed", { scope, message: name === "TimeoutError" || name === "AbortError" ? "Tashqi baza javobi kechikdi." : "Tashqi baza bilan aloqa bo‘lmadi." });
  }
  if (res.status === 429) return result("rate_limited", { scope, message: "Tashqi baza limiti tugadi. Keyinroq urinib ko‘ring." });
  if (!res.ok) {
    console.warn(`[scan] web-risk: HTTP ${res.status}`);
    const message = res.status === 401 || res.status === 403 ? "Tashqi baza kaliti noto‘g‘ri yoki API yoqilmagan." : "Tashqi bazada vaqtinchalik xato.";
    return result("failed", { scope, message });
  }
  const text = await readCapped(res).catch(() => null);
  if (text === null) return result("failed", { scope, message: "Tashqi baza javobi juda katta." });
  let parsed: z.infer<typeof ResponseSchema>;
  try {
    const p = ResponseSchema.safeParse(JSON.parse(text || "{}"));
    if (!p.success) throw new Error("schema");
    parsed = p.data;
  } catch {
    return result("failed", { scope, message: "Tashqi baza javobi kutilgan formatda emas." });
  }
  const threats = (parsed.threat?.threatTypes ?? []).filter((t) => (THREAT_TYPES as readonly string[]).includes(t));
  return result("checked", { scope, threats });
}

function json(body: ExternalCheck, status: number): Response {
  return Response.json(body, { status, headers: AI_PRIVATE_HEADERS });
}

/** POST /api/scan/reputation zanjiri: origin → kalit → o'lcham → Zod → URL xavfsizligi → maxfiylik → limit → chaqiruv. */
export async function handleReputation(req: Request): Promise<Response> {
  if (!sameOrigin(req)) return json(result("failed", { message: "So‘rov boshqa saytdan kelgani uchun rad etildi." }), 403);
  if (!webRiskConfigured()) return json(result("unconfigured", { message: "Tashqi baza ulanmagan." }), 503);
  const body = await readJson(req, 4096);
  if (!body.ok) return json(result("failed", { message: "So‘rov noto‘g‘ri." }), body.code === "too_large" ? 413 : 400);
  const input = ReputationRequest.safeParse(body.value);
  if (!input.success) return json(result("failed", { message: "So‘rov noto‘g‘ri yoki rozilik belgilanmagan." }), 400);
  const n = normalizeUrlInput(input.data.url);
  if (!n.ok || (n.url.protocol !== "https:" && n.url.protocol !== "http:") || n.notes.hiddenChars > 0) {
    return json(result("failed", { message: "Faqat oddiy http/https havolani tekshirish mumkin." }), 400);
  }
  if (classifyHost(n.url.hostname)) return json(result("blocked_private", { message: "Ichki yoki lokal manzil tashqi bazaga yuborilmaydi." }), 422);
  const { scope } = input.data;
  if (scope === "full" && detectSensitive(n.url).sensitive) {
    return json(result("blocked_sensitive", { scope, message: "Havolada maxfiy ma’lumot bo‘lishi mumkin — to‘liq havola yuborilmadi." }), 422);
  }
  const u = n.url;
  // #fragment hech qachon yuborilmaydi; host rejimida faqat https://domen/ ko'rinishi.
  const target = scope === "host" ? `${u.protocol}//${u.hostname}/` : `${u.protocol}//${u.host}${u.pathname}${u.search}`;
  const token = takeToken(`scan:${clientKey(req)}`);
  if (token !== true) return json(result("rate_limited", { scope, message: "Juda ko‘p so‘rov. Bir oz kutib turing." }), 429);
  const out = await lookupWebRisk(target, scope, req.signal);
  return json(out, out.status === "checked" ? 200 : out.status === "rate_limited" ? 429 : out.status === "unconfigured" ? 503 : 502);
}
