# Gemini integratsiyasi — arxitektura va integratsiya xaritasi

Sana: 28.11.2026 · Holat: lokal developmentda ishlaydi, production'da sukut bo'yicha yopiq · Deploy/push qilinmagan.

## 1. Audit (o'zgartirishdan oldin)

| Narsa | Topilgan holat |
|---|---|
| Stack | Next.js 16.4.6 App Router (Turbopack), React 19, TS strict, Zod 4, Dexie (IndexedDB), pdf-lib |
| AI/OCR | Yo'q edi. Admin integratsiyalarida «LLM/AI — ULANMAGAN», chekda «OCR ulanmagan» deb halol yozilgan. Soxta «AI tahlil» tugmasi topilmadi. |
| Server qismi | `app/api` yo'q edi — butun ilova brauzerda ishlardi |
| `.env` | `.env.local` yo'q edi. `.gitignore` da `.env.*` (faqat `!.env.example` ruxsat) bor. |
| Baseline | lint 0 · typecheck 0 · unit 85/85 · build OK (Gemini ishidan oldin, V6 o'zgarishlari bilan) |

## 2. Arxitektura

```
Brauzer (client)                                 Next.js server (Node runtime)                 Google
──────────────────────────────────────────────    ─────────────────────────────────────────    ─────────
features/ai/*  (UI, rozilik, preview)
  ├─ lib/ai/redact.ts   PII maskalash ─────┐
  ├─ ImageRedactor      piksel maskalash    │  POST /api/ai/{receipt,message,url,draft}
  └─ client.ts  fetch + bekor + dedupe ─────┴─▶  handleAi():
                                                 1 sameOrigin (403)
                                                 2 kalit/muhit (503 no_key | disabled)
                                                 3 tana o'lchami (413) + JSON (400)
                                                 4 Zod input, consent === true (400)
                                                 5 rate limit 6/daq, 80/kun (429 + Retry-After)
                                                 6 bir vaqtda ≤ 2 ta
                                                 7 tasks.ts: qayta maskalash, <DATA> qobiq
                                                 8 callGemini(): timeout 30–45 s ───────────▶ generateContent
                                                 9 JSON → Zod output (502 bad_output)  ◀───── (structured JSON)
                                                10 post-check: iqtibos matnda bormi, qonun moddasi
◀── { ok, data, meta:{model,ms,source:"gemini"}, notices } ─┘
```

- Kalit faqat `process.env.GEMINI_API_KEY` (server) orqali o'qiladi.
- Barcha server fayllarida `import "server-only"` bor. SDK (`@google/genai` 3.6.1) faqat serverda, `import()` orqali, kerak bo'lganda yuklanadi.
- `GET /api/ai/status` → `{configured, enabled, model, env, reason, health}`. Faqat boolean va model nomi qaytadi.
- `POST /api/ai/health` → admin «Ulanishni sinash» uchun haqiqiy kichik so'rov. Faqat same-origin, 15 soniyada bir marta.

## 3. Model tanlovi

| Model | 28.11.2026 dagi sinov natijasi (shu kalit bilan) |
|---|---|
| `gemini-2.5-flash`, `gemini-2.5-flash-lite` | **404**: «no longer available to new users» |
| `gemini-3.5-flash` | 503: «high demand» (vaqtinchalik) |
| `gemini-3.8-flash` | OK, lekin bitta kichik javob 214 s |
| **`gemini-3.5-flash-lite`** | **OK, ~0.7 s matn; chek rasmi ~3.9 s; structured JSON to'g'ri** |

Tanlov: `GEMINI_MODEL=gemini-3.5-flash-lite` — `.env.local` da va koddagi standart qiymatda. Sabablari:
- bu kalit bilan ishlaydi;
- tez;
- multimodal (rasm) va `responseJsonSchema` ni qo'llaydi (smoke-testda tasdiqlandi);
- `flash-lite` toifasi bepul tarifda.

Model env orqali almashtiriladi. Gemini 3.x uchun `thinkingLevel: LOW` va fikrlash tokenlariga zaxira qo'yilgan.

## 4. Funksiyalar xaritasi

| # | Holat (scenario) | Lokal zanjir (o'zgarmagan) | Qo'shilgan AI qadam (ixtiyoriy) |
|---|---|---|---|
| 1 | Soxta to'lov cheki | fayl → qo'lda maydonlar → bank bilan solishtirish → ishga saqlash | **AI chekni o'qish**: maskalash → preview → rozilik → maydonlar → «Maydonlarga qo'yish» → odatdagi solishtirish |
| 2 | Soxta internet do'kon | havola tahlili (lokal) | **AI izohi**: tozalangan havola + lokal belgilar |
| 3 | Mahsulot kelmadi | forma → voqealar → murojaat | **AI qoralama**: o'rinbosarli faktlar |
| 4 | Telegram/Instagram | xabar qoidalari | **AI xabar tahlili** (maskalangan) |
| 5 | Soxta bank xabari | OTP/PIN/CVV qoidalari | AI xabar tahlili |
| 6 | Xavfli QR | QR brauzerda o'qiladi → havola tahlili | QR ichida URL bo'lsa — AI izohi |
| 7 | Soxta kuryer xabari | xabar qoidalari | AI xabar tahlili |
| 8 | Sifatsiz mahsulot | forma → rasmlar → murojaat | AI qoralama |
| 9 | Pul qaytarilmayapti | forma → murojaat | AI qoralama |
| 10 | Investitsiya/ish taklifi | xabar qoidalari | AI xabar tahlili |

AI ishlamasa (kalit yo'q, limit, xato) hamma lokal zanjir to'liq ishlaydi. UI holatni halol aytadi: «Gemini kaliti sozlanmagan — lokal tekshiruv to'liq ishlaydi».

## 5. Fayllar

| Fayl | Vazifa |
|---|---|
| `lib/ai/schemas.ts` | So'rov va javob Zod sxemalari, xato kodlari va o'zbekcha matnlari (umumiy, sirsiz) |
| `lib/ai/redact.ts` | `redactText`, `sanitizeUrlForAi`, o'rinbosarlar |
| `lib/ai/server/config.ts` | Kalit bormi (boolean), model, production'da yopiqlik |
| `lib/ai/server/guard.ts` | Origin, rate limit, concurrency, tana o'lchami, javob statuslari |
| `lib/ai/server/gemini.ts` | SDK chaqiruvi, xato xaritasi, `handleAi` zanjiri, health holati |
| `lib/ai/server/tasks.ts` | 4 vazifa: promptlar, rasm signaturasi va o'lchami, post-check |
| `app/api/ai/*/route.ts` | 6 route: receipt, message, url, draft, status, health |
| `features/ai/*` | UI: `AiParts`, `ImageRedactor`, `AiReceipt`, `AiMessage`, `AiUrl`, `AiDraft`, `GeminiAdmin`, `client`, `convert` |
| `scripts/gemini-diagnose.mjs`, `gemini-smoke.mjs`, `gemini-ui-check.mjs` | Kalitni oshkor qilmaydigan tashxis, real API va Chrome sinovlari |
| `tests/unit/ai.test.ts` | 24 ta mock test (haqiqiy API emas) |

## 6. Tugallanmagan / ataylab qilinmagan

- PDF chekni AI'ga yuborish — qilinmagan (faqat JPEG/PNG; PDF bo'lsa qo'lda kiritiladi).
- Bardoshli (Redis/KV) rate-limit va autentifikatsiya — yo'q. Shu sabab production'da AI yopiq.
- Seller profili (do'kon tavsifi) uchun alohida AI ekran — qilinmagan. Do'kon havolasi «AI izohi» orqali qamrab olingan.
- Lokal OCR (brauzerda) — yo'q.
