import { MessageRequest } from "@/lib/ai/schemas";
import { handleAi } from "@/lib/ai/server/gemini";
import { analyzeMessage } from "@/lib/ai/server/tasks";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 45;

/** POST /api/ai/message — foydalanuvchi roziligi bilan, faqat serverda Gemini chaqiriladi. */
export async function POST(req: Request) {
  return handleAi(req, { maxBytes: 40000, input: MessageRequest, run: analyzeMessage });
}
