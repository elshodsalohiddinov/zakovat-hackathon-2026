import { readAiConfig } from "@/lib/ai/server/config";
import { health } from "@/lib/ai/server/gemini";
import { AI_PRIVATE_HEADERS } from "@/lib/ai/server/guard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET /api/ai/status — faqat holat (boolean, model nomi, oxirgi health-check). Kalit qiymati HECH QACHON qaytarilmaydi. */
export async function GET() {
  const cfg = readAiConfig();
  return Response.json(
    { configured: cfg.configured, enabled: cfg.enabled, model: cfg.model, env: cfg.env, reason: cfg.reason ?? null, dataRetention: "not_stored", activation: "explicit_click", health },
    { headers: AI_PRIVATE_HEADERS },
  );
}
