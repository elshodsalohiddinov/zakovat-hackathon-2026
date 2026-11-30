import { AI_PRIVATE_HEADERS } from "@/lib/ai/server/guard";
import { PROVIDER_NAME, handleReputation, webRiskConfigured } from "@/lib/scan/server/web-risk";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 15;

/** GET — faqat holat: tashqi baza ulanganmi (kalit qiymati HECH QACHON qaytarilmaydi). */
export async function GET() {
  return Response.json({ provider: PROVIDER_NAME, configured: webRiskConfigured(), sandbox: false, virusTotal: false }, { headers: AI_PRIVATE_HEADERS });
}

/** POST — foydalanuvchi roziligi va tugmasi bilan, bitta havolani Google Web Risk bazasida qidiradi. */
export async function POST(req: Request) {
  return handleReputation(req);
}
