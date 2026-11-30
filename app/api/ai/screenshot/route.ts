import { ScreenshotRequest } from "@/lib/ai/schemas";
import { handleAi } from "@/lib/ai/server/gemini";
import { analyzeScreenshot } from "@/lib/ai/server/tasks";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 45;

/** POST /api/ai/screenshot — faqat rozilik bilan; rasm saqlanmaydi. */
export async function POST(req: Request) {
  return handleAi(req, { maxBytes: 6_000_000, input: ScreenshotRequest, run: analyzeScreenshot });
}
