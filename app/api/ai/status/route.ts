import { readAiConfig } from "@/lib/ai/server/config";
import { health } from "@/lib/ai/server/gemini";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET /api/ai/status — faqat holat (boolean, model nomi, oxirgi health-check). Kalit qiymati HECH QACHON qaytarilmaydi. */
export async function GET() {
  const cfg = readAiConfig();
  return Response.json(
    { configured: cfg.configured, enabled: cfg.enabled, model: cfg.model, env: cfg.env, reason: cfg.reason ?? null, health },
    { headers: { "Cache-Control": "no-store" } },
  );
}
