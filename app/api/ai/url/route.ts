import { UrlRequest } from "@/lib/ai/schemas";
import { handleAi } from "@/lib/ai/server/gemini";
import { explainUrl } from "@/lib/ai/server/tasks";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** POST /api/ai/url — foydalanuvchi roziligi bilan, faqat serverda Gemini chaqiriladi. */
export async function POST(req: Request) {
  return handleAi(req, { maxBytes: 20000, input: UrlRequest, run: explainUrl });
}
