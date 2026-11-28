# Gemini — ishlatish qo'llanmasi (lokal)

## 1. Kalitni qo'yish

1. Loyiha ildizidagi `.env.local` faylini oching (u git'ga kirmaydi).
2. Kalitni quyidagicha joylang — qo'shtirnoq va bo'sh joysiz:
   ```
   GEMINI_API_KEY=SHU_YERGA_HAQIQIY_KALIT
   ```
3. Ixtiyoriy: modelni almashtirish uchun `GEMINI_MODEL=…` qatorini qo'shing. Model nomi faqat harf, raqam, nuqta va chiziqchadan iborat bo'lishi kerak.
4. Dev serverni qayta ishga tushiring:
   ```
   npm run dev -- -p 3001
   ```
   Next.js `.env.local` ni faqat ishga tushganda o'qiydi.

**Kalitni hech qachon chatga, issue'ga, commit'ga yoki `NEXT_PUBLIC_*` o'zgaruvchiga qo'ymang.**

## 2. Tekshirish

- `http://localhost:3001/admin/integratsiyalar` → **Google Gemini API** kartasi:
  - «Kalit sozlangan» yoki «Kalit yo'q» belgisi; kalit qiymati ko'rsatilmaydi;
  - model nomi;
  - «Ulanishni sinash (haqiqiy so'rov)» tugmasi — shaxsiy ma'lumotsiz kichik so'rov yuboradi, 15 soniyada bir martadan ko'p ishlamaydi.
- Terminal orqali (kalitni chiqarmaydi):
  ```
  node scripts/gemini-diagnose.mjs                 # kalit bormi va qaysi modellar ruxsat etilgan
  node scripts/gemini-diagnose.mjs gemini-3.5-flash-lite   # bitta modelga sinov so'rovi
  node scripts/gemini-smoke.mjs http://localhost:3001      # 4 ta endpoint, NAMUNA ma'lumot bilan
  ```

## 3. Xato kodlari (UI va API bir xil)

| Kod | HTTP | Ma'nosi | Nima qilish kerak |
|---|---|---|---|
| `no_key` | 503 | `.env.local` da kalit yo'q | Kalitni qo'ying va serverni qayta ishga tushiring |
| `disabled` | 503 | Production'da AI o'chiq | Pastdagi 5-bo'limga qarang |
| `invalid_key` | 502 | Kalit noto'g'ri yoki bekor qilingan | AI Studio → API keys |
| `permission` | 502 | Loyiha yoki modelga ruxsat yo'q | AI Studio'da loyiha ruxsatlarini tekshiring |
| `model_not_found` | 502 | `GEMINI_MODEL` mavjud emas yoki yangi foydalanuvchilarga yopilgan | `gemini-diagnose.mjs` ro'yxatidan model tanlang |
| `quota` | 429 | Bepul limit tugadi | Kuting (`Retry-After`), qayta-qayta bosmang |
| `rate_limited` | 429 | DalilBox limiti: 6/daqiqa, 80/kun, bir vaqtda 2 ta | Kuting |
| `timeout` | 504 | 30 s (qoralamada 45 s) ichida javob kelmadi | Qayta urinib ko'ring |
| `bad_output` | 502 | Javob JSON sxemaga mos kelmadi | Qayta urinib ko'ring yoki lokal natijadan foydalaning |
| `blocked` | 422 | Xavfsizlik filtri javob bermadi | Lokal natijadan foydalaning |
| `forbidden_origin` | 403 | So'rov boshqa saytdan kelgan | — |
| `too_large` | 413 | Matn 8000 belgidan yoki rasm 4 MB dan katta | Qisqartiring |

## 4. Limitlar

- So'rov tanasi: chek ≤ 6 MB (base64), xabar ≤ 40 KB, havola ≤ 20 KB, qoralama ≤ 60 KB. `Content-Length` ga ishonilmaydi, tana haqiqatan o'lchanadi.
- Rasm: faqat JPEG/PNG. Signatura (magic bytes) va o'lcham tekshiriladi: 32–2048 px.
- Chiqish: har funksiyada `maxOutputTokens` cheklangan. Gemini 3.x uchun fikrlash tokenlariga zaxira qo'shilgan.
- Limiter **bitta Node jarayoni xotirasida** ishlaydi. Lokal development uchun yetarli, lekin serverless yoki ko'p instansli deployda global kafolat bermaydi.

## 5. Deploy paydo bo'lsa (hozir QILINMAYDI)

Production'da AI endpointlari sukut bo'yicha **yopiq** (`disabled`). Ochishdan oldin:

1. Foydalanuvchi autentifikatsiyasi va har bir foydalanuvchiga kvota kerak.
2. Bardoshli rate-limit kerak (Redis/KV). Jarayon xotirasidagi limiter bunga yetmaydi.
3. Kalit hosting provayderining **server** environment variable'iga qo'yiladi (masalan, Vercel → Settings → Environment Variables → `GEMINI_API_KEY`, faqat Production/Preview). `NEXT_PUBLIC_` prefiksi ishlatilmaydi.
4. Shundan keyingina `GEMINI_ENABLED_IN_PRODUCTION=true` qo'yiladi.
5. Billing faqat egasining ongli qarori bilan yoqiladi.
