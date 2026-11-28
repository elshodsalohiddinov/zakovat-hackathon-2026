import { ReceiptRequest } from "@/lib/ai/schemas";
import { handleAi } from "@/lib/ai/server/gemini";
import { extractReceipt } from "@/lib/ai/server/tasks";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** POST /api/ai/receipt — foydalanuvchi roziligi bilan, faqat serverda Gemini chaqiriladi. */
export async function POST(req: Request) {
  return handleAi(req, { maxBytes: 6000000, input: ReceiptRequest, run: extractReceipt });
}
