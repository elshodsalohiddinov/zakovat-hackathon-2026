import "server-only";
import { z } from "zod";
import type { AiErrorCode, AiResponse } from "@/lib/ai/schemas";
import { apiKey, readAiConfig } from "@/lib/ai/server/config";
import { acquireSlot, AI_PRIVATE_HEADERS, clientKey, fail, readJson, releaseSlot, sameOrigin, takeToken } from "@/lib/ai/server/guard";

export class AiError extends Error {
  constructor(public code: AiErrorCode) {
    super(code);
  }
}

export type Part = { text: string } | { inlineData: { mimeType: string; data: string } };

export interface CallOptions<T extends z.ZodType> {
  system: string;
  parts: Part[];
  schema: T;
  maxOutputTokens: number;
  timeoutMs?: number;
  signal?: AbortSignal;
}

/** Provayder xatosini kalitni oshkor qilmaydigan aniq kodga aylantiradi. */
export function mapProviderError(e: unknown): AiErrorCode {
  if (e instanceof AiError) return e.code;
  const name = (e as { name?: string })?.name ?? "";
  if (name === "AbortError" || name === "TimeoutError") return "timeout";
  const status = Number((e as { status?: number })?.status ?? 0);
  const msg = String((e as { message?: string })?.message ?? "").toLowerCase();
  if (msg.includes("api key not valid") || msg.includes("api_key_invalid") || msg.includes("invalid api key")) return "invalid_key";
  if (status === 401) return "invalid_key";
  if (status === 403) return msg.includes("api key") ? "invalid_key" : "permission";
  if (status === 404 || (msg.includes("model") && msg.includes("not found"))) return "model_not_found";
  if (status === 429 || msg.includes("resource_exhausted") || msg.includes("quota")) return "quota";
  if (status === 400) return "bad_request";
  if (status >= 500) return "provider";
  if (msg.includes("fetch failed") || msg.includes("enotfound") || msg.includes("econn")) return "network";
  return "provider";
}

function jsonSchemaFor(schema: z.ZodType): unknown {
  const js = z.toJSONSchema(schema) as Record<string, unknown>;
  delete js.$schema;
  return js;
}

let clientPromise: Promise<import("@google/genai").GoogleGenAI> | null = null;
function client() {
  // SDK faqat serverda va faqat kerak bo'lganda yuklanadi.
  clientPromise ??= import("@google/genai").then(({ GoogleGenAI }) => new GoogleGenAI({ apiKey: apiKey() }));
  return clientPromise;
}

/** Testlar uchun: SDK chaqiruvini almashtirish imkoniyati. */
type Generator = (args: { model: string; system: string; parts: Part[]; jsonSchema: unknown; maxOutputTokens: number; signal: AbortSignal }) => Promise<{ text: string | undefined; blocked?: boolean }>;
let generator: Generator | null = null;
export function __setGeneratorForTests(g: Generator | null): void {
  generator = g;
}

async function sdkGenerate({ model, system, parts, jsonSchema, maxOutputTokens, signal }: Parameters<Generator>[0]) {
  const ai = await client();
  const res = await ai.models.generateContent({
    model,
    contents: [{ role: "user", parts }],
    config: {
      systemInstruction: system,
      responseMimeType: "application/json",
      responseJsonSchema: jsonSchema,
      // Gemini 3.x da fikrlash tokenlari ham chiqish limitiga kiradi — zaxira qo'shiladi.
      maxOutputTokens: model.startsWith("gemini-3") ? maxOutputTokens + 2048 : maxOutputTokens,
      temperature: 0.2,
      abortSignal: signal,
      ...(model.startsWith("gemini-2.5-flash")
        ? { thinkingConfig: { thinkingBudget: 0 } }
        : model.startsWith("gemini-3")
          ? { thinkingConfig: { thinkingLevel: "LOW" as import("@google/genai").ThinkingLevel } }
          : {}),
    },
  });
  const blocked = Boolean(res.promptFeedback?.blockReason) || res.candidates?.[0]?.finishReason === "SAFETY";
  return { text: res.text, blocked };
}

export async function callGemini<T extends z.ZodType>(opts: CallOptions<T>): Promise<{ data: z.infer<T>; model: string; ms: number }> {
  const cfg = readAiConfig();
  if (!cfg.configured) throw new AiError("no_key");
  if (!cfg.enabled) throw new AiError("disabled");
  const started = Date.now();
  const timeout = AbortSignal.timeout(opts.timeoutMs ?? 30_000);
  const signal = opts.signal ? AbortSignal.any([opts.signal, timeout]) : timeout;
  let out: { text: string | undefined; blocked?: boolean };
  try {
    out = await (generator ?? sdkGenerate)({ model: cfg.model, system: opts.system, parts: opts.parts, jsonSchema: jsonSchemaFor(opts.schema), maxOutputTokens: opts.maxOutputTokens, signal });
  } catch (e) {
    throw new AiError(signal.aborted ? "timeout" : mapProviderError(e));
  }
  if (out.blocked) throw new AiError("blocked");
  const raw = (out.text ?? "").trim().replace(/^```(?:json)?\s*/i, "").replace(/```$/, "");
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new AiError("bad_output");
  }
  const checked = opts.schema.safeParse(parsed);
  if (!checked.success) throw new AiError("bad_output");
  return { data: checked.data, model: cfg.model, ms: Date.now() - started };
}

/** Oxirgi muvaffaqiyatli/xato health-check (jarayon xotirasida, sirsiz). */
export const health: { lastOkAt?: string; lastErrorAt?: string; lastError?: AiErrorCode; lastMs?: number } = {};

interface HandleOptions<I extends z.ZodType, O> {
  maxBytes: number;
  input: I;
  run: (input: z.infer<I>, signal: AbortSignal) => Promise<{ data: O; model: string; ms: number; notices?: string[] }>;
}

/** Barcha AI route'lar uchun umumiy himoya zanjiri: origin → kalit/muhit → limit → o'lcham → validatsiya → chaqiruv. */
export async function handleAi<I extends z.ZodType, O>(req: Request, opts: HandleOptions<I, O>): Promise<Response> {
  if (!sameOrigin(req)) return fail("forbidden_origin");
  const cfg = readAiConfig();
  if (!cfg.configured) return fail("no_key");
  if (!cfg.enabled) return fail("disabled");
  const body = await readJson(req, opts.maxBytes);
  if (!body.ok) return fail(body.code);
  const input = opts.input.safeParse(body.value);
  if (!input.success) return fail("bad_request");
  const token = takeToken(clientKey(req));
  if (token !== true) return fail("rate_limited", token);
  if (!acquireSlot()) return fail("rate_limited", 5);
  try {
    const r = await opts.run(input.data, req.signal);
    const res: AiResponse<O> = { ok: true, data: r.data, meta: { model: r.model, ms: r.ms, source: "gemini", retention: "not_stored" }, ...(r.notices?.length ? { notices: r.notices } : {}) };
    return Response.json(res, { headers: AI_PRIVATE_HEADERS });
  } catch (e) {
    const code = mapProviderError(e);
    // Faqat kod va vaqt yoziladi — matn, rasm yoki kalit EMAS.
    console.warn(`[ai] ${new URL(req.url).pathname} xato: ${code}`);
    return fail(code, code === "quota" ? 60 : undefined);
  } finally {
    releaseSlot();
  }
}
