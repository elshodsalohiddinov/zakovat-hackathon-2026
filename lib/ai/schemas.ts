// Gemini so'rov/javob sxemalari. Brauzer ham, server ham import qiladi — bu yerda HECH QANDAY sir yo'q.
import { z } from "zod";

export const AI_LIMITS = {
  messageChars: 8000,
  urlChars: 600,
  draftChars: 12000,
  imageBytes: 4 * 1024 * 1024,
  imageSide: 2048,
} as const;

export const PLATFORMS = ["SMS", "Telegram", "Instagram", "Email", "Boshqa"] as const;

const consent = z.literal(true, { error: "Rozilik belgilanmagan." });

/* ---------- So'rovlar ---------- */

export const ReceiptRequest = z.object({
  consent,
  mime: z.enum(["image/jpeg", "image/png"]),
  imageBase64: z.string().min(100).max(Math.ceil((AI_LIMITS.imageBytes * 4) / 3) + 8),
  redacted: z.boolean(),
});

export const MessageRequest = z.object({
  consent,
  platform: z.enum(PLATFORMS),
  text: z.string().trim().min(3).max(AI_LIMITS.messageChars),
});

export const UrlRequest = z.object({
  consent,
  url: z.string().trim().min(3).max(AI_LIMITS.urlChars),
  /** Lokal qoidalar topgan dalillar: AI faqat shularga (va tashqi baza javobiga) tayanadi. */
  evidence: z.array(z.object({ id: z.string().max(60), title: z.string().max(200), severity: z.enum(["info", "caution", "high"]) })).max(20),
  external: z
    .object({
      status: z.enum(["not_requested", "blocked_sensitive", "blocked_private", "unconfigured", "checked", "failed", "rate_limited"]),
      provider: z.string().max(60).optional(),
      scope: z.enum(["full", "host"]).optional(),
      threats: z.array(z.string().max(60)).max(5).optional(),
    })
    .optional(),
  qrKind: z.string().max(40).optional(),
});

export const ScreenshotRequest = z.object({
  consent,
  mime: z.enum(["image/jpeg", "image/png"]),
  imageBase64: z.string().min(100).max(Math.ceil((AI_LIMITS.imageBytes * 4) / 3) + 8),
  redacted: z.boolean(),
  urlContext: z.string().trim().max(AI_LIMITS.urlChars).optional(),
});

export const DraftRequest = z.object({
  consent,
  type: z.enum(["shikoyat", "refund", "umumiy"]),
  recipientKind: z.string().max(200),
  facts: z.string().max(AI_LIMITS.draftChars),
  timeline: z.string().max(4000),
  amount: z.string().max(60),
  evidence: z.string().max(2000),
  request: z.string().max(3000),
});

/* ---------- Javoblar (Gemini structured output) ---------- */
// Diqqat: modelga yuboriladigan sxema sodda bo'lishi kerak; uzunlik cheklovlari serverda qo'llanadi.

export const ReceiptExtraction = z.object({
  amount: z.number().nullable().describe("Chekda aniq ko'ringan summa, faqat raqam. Ko'rinmasa null."),
  currency: z.string().nullable().describe("Valyuta, masalan UZS. Ko'rinmasa null."),
  paymentDateTime: z.string().nullable().describe("Chekdagi sana va vaqt, iloji bo'lsa YYYY-MM-DDTHH:mm. Ko'rinmasa null."),
  transactionId: z.string().nullable(),
  senderName: z.string().nullable(),
  recipientName: z.string().nullable(),
  payerService: z.string().nullable().describe("To'lov ilovasi yoki xizmat nomi, chekda yozilgan bo'lsa."),
  visibleStatus: z.string().nullable().describe("Chekda yozilgan holat matni (masalan 'Muvaffaqiyatli'), o'zgartirmasdan."),
  rawTextExcerpt: z.string().nullable().describe("Chekdagi asosiy matndan qisqa parcha (300 belgigacha)."),
  uncertainFields: z.array(z.string()).describe("Ishonchsiz o'qilgan maydon nomlari."),
  warnings: z.array(z.string()).describe("Chekdagi o'zaro nomuvofiqliklar (masalan sana kelajakda, summa 0). Hukm emas."),
  notes: z.array(z.string()),
  isReceipt: z.boolean().describe("Rasm to'lov cheki yoki o'tkazma tasdig'iga o'xshaydimi."),
});
export type ReceiptExtraction = z.infer<typeof ReceiptExtraction>;

export const MessageAnalysis = z.object({
  summary: z.string().describe("1–2 jumla, xolis, o'zbek lotin alifbosida."),
  observedRedFlags: z.array(
    z.object({
      label: z.string(),
      excerpt: z.string().describe("Foydalanuvchi matnidan AYNAN ko'chirilgan qisqa parcha."),
      explanation: z.string(),
      safeNextStep: z.string(),
      severity: z.enum(["info", "caution", "high"]),
    }),
  ),
  unknowns: z.array(z.string()).describe("Matndan aniqlab bo'lmaydigan narsalar."),
  saferActions: z.array(z.string()),
});
export type MessageAnalysis = z.infer<typeof MessageAnalysis>;

export const UrlExplanation = z.object({
  summary: z.string().describe("1-2 jumla: faqat berilgan dalillarga asoslangan xulosa."),
  risks: z.array(
    z.object({
      label: z.string(),
      explanation: z.string(),
      evidenceId: z.string().describe("Berilgan dalil ID si (masalan url-userinfo) yoki tashqi baza uchun 'external'. Boshqa qiymat bo'lmasin."),
    }),
  ),
  whatKnown: z.array(z.string()).describe("Dalillardan aniq ma'lum bo'lgan narsalar."),
  whatUnknown: z.array(z.string()).describe("Tekshirilmagan va bilinmaydigan narsalar."),
  safeNextSteps: z.array(z.string()),
});
export type UrlExplanation = z.infer<typeof UrlExplanation>;

/** Server qayta ishlagan javob: dalilsiz bandlar olib tashlangan, qo'llab-quvvatlovchi dalil ID lari va cheklov qo'shilgan. */
export type UrlExplanationResult = UrlExplanation & { supportingEvidenceIds: string[]; limitation: string };

export const ScreenshotAnalysis = z.object({
  summary: z.string(),
  observedSignals: z.array(
    z.object({
      label: z.string(),
      evidence: z.string().describe("Screenshotda ko‘rinib turgan qisqa matn yoki vizual belgi."),
      explanation: z.string(),
      severity: z.enum(["info", "caution", "high"]),
    }),
  ),
  unknowns: z.array(z.string()),
  saferActions: z.array(z.string()),
});
export type ScreenshotAnalysis = z.infer<typeof ScreenshotAnalysis>;

export const DraftOutput = z.object({
  draft: z.string().describe("To'liq murojaat matni, o'rinbosarlar [ISM], [ALOQA], [HUDUD], [QABUL_QILUVCHI] saqlangan holda."),
  ambiguities: z.array(z.string()).describe("Foydalanuvchi aniqlashtirishi kerak bo'lgan joylar."),
});
export type DraftOutput = z.infer<typeof DraftOutput>;

/* ---------- Umumiy javob konverti ---------- */

export type AiErrorCode =
  | "disabled"
  | "no_key"
  | "invalid_key"
  | "permission"
  | "quota"
  | "rate_limited"
  | "timeout"
  | "model_not_found"
  | "bad_output"
  | "blocked"
  | "provider"
  | "bad_request"
  | "too_large"
  | "forbidden_origin"
  | "network";

export interface AiMeta {
  model: string;
  ms: number;
  source: "gemini";
  retention: "not_stored";
}

export type AiResponse<T> = { ok: true; data: T; meta: AiMeta; notices?: string[] } | { ok: false; code: AiErrorCode; message: string; retryAfter?: number };

export const AI_ERROR_TEXT: Record<AiErrorCode, string> = {
  disabled: "AI tahlil bu muhitda o‘chirilgan. Lokal tekshiruv to‘liq ishlaydi.",
  no_key: "Gemini kaliti sozlanmagan (.env.local). Lokal tekshiruvdan foydalaning.",
  invalid_key: "Gemini kaliti noto‘g‘ri yoki bekor qilingan. Kalitni AI Studio’da tekshiring.",
  permission: "Bu kalit yoki loyiha uchun modelga ruxsat yo‘q.",
  quota: "Gemini bepul limiti tugadi yoki vaqtincha cheklandi. Keyinroq urinib ko‘ring.",
  rate_limited: "Juda ko‘p so‘rov. Bir oz kutib, qayta urinib ko‘ring.",
  timeout: "Gemini javobi kechikdi (vaqt tugadi). Qayta urinib ko‘ring.",
  model_not_found: "Sozlangan Gemini modeli topilmadi. GEMINI_MODEL qiymatini tekshiring.",
  bad_output: "AI javobi kutilgan formatda kelmadi. Qayta urinib ko‘ring yoki lokal natijadan foydalaning.",
  blocked: "AI bu so‘rovga javob bermadi (xavfsizlik filtri). Lokal natijadan foydalaning.",
  provider: "Gemini xizmatida vaqtinchalik xato. Keyinroq urinib ko‘ring.",
  bad_request: "So‘rov noto‘g‘ri yoki to‘liq emas.",
  too_large: "Yuborilayotgan ma’lumot juda katta.",
  forbidden_origin: "So‘rov boshqa saytdan kelgani uchun rad etildi.",
  network: "Server bilan aloqa bo‘lmadi. Internet yoki lokal serverni tekshiring.",
};
