import { z } from "zod";
import { readAiConfig } from "@/lib/ai/server/config";
import { fail, sameOrigin } from "@/lib/ai/server/guard";
import { callGemini, health, mapProviderError } from "@/lib/ai/server/gemini";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

let lastRun = 0;
const Pong = z.object({ ok: z.boolean(), word: z.string() });

/**
 * POST /api/ai/health — admin «Ulanishni sinash» tugmasi uchun HAQIQIY, juda kichik so'rov
 * (shaxsiy ma'lumotsiz). Faqat shu saytdan, 15 soniyada bir marta.
 */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail("forbidden_origin");
  const cfg = readAiConfig();
  if (!cfg.configured) return fail("no_key");
  if (!cfg.enabled) return fail("disabled");
  const wait = Math.ceil((lastRun + 15_000 - Date.now()) / 1000);
  if (wait > 0) return fail("rate_limited", wait);
  lastRun = Date.now();
  try {
    const r = await callGemini({
      system: "Faqat JSON qaytar. ok=true va word maydoniga 'salom' so'zini yoz.",
      parts: [{ text: "Ulanish sinovi." }],
      schema: Pong,
      maxOutputTokens: 40,
      timeoutMs: 20_000,
    });
    health.lastOkAt = new Date().toISOString();
    health.lastMs = r.ms;
    health.lastError = undefined;
    return Response.json({ ok: true, model: r.model, ms: r.ms, at: health.lastOkAt, sample: r.data.ok === true }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    const code = mapProviderError(e);
    health.lastErrorAt = new Date().toISOString();
    health.lastError = code;
    return fail(code, code === "quota" ? 60 : undefined);
  }
}
