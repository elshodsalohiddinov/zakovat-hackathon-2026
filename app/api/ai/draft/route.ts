import { DraftRequest } from "@/lib/ai/schemas";
import { handleAi } from "@/lib/ai/server/gemini";
import { draftComplaint } from "@/lib/ai/server/tasks";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** POST /api/ai/draft — foydalanuvchi roziligi bilan, faqat serverda Gemini chaqiriladi. */
export async function POST(req: Request) {
  return handleAi(req, { maxBytes: 60000, input: DraftRequest, run: draftComplaint });
}
