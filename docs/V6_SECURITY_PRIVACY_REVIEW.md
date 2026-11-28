# V6 xavfsizlik va maxfiylik ko'rib chiqishi

Sana: 28.11.2026. Qamrov: V6 o'zgarishlari va Gemini integratsiyasi. Batafsil AI maxfiyligi: [GEMINI_PRIVACY.md](GEMINI_PRIVACY.md).

| # | Tekshiruv | Natija | Dalil |
|---|---|---|---|
| S01 | Gemini kaliti client bundle'da | **Yo'q** — `.next/static` da topilmadi (0 fayl) | Build'dan keyin skript bilan qidirildi (qiymat chiqarilmadi) |
| S02 | Kalit server build, manba, hujjat, test va skriptlarda | **Yo'q** (0 fayl) | Xuddi shu skript |
| S03 | `.env.local` git'da | **Yo'q** — `git check-ignore` tasdiqladi; `git ls-files` 0; git tarixida `GEMINI_API_KEY=A…` 0 | |
| S04 | `NEXT_PUBLIC_` orqali kalit | Ishlatilmagan | `lib/ai/server/config.ts` |
| S05 | SDK client bundle'da | **Yo'q** — `generativelanguage.googleapis.com` `.next/static` da 0 | `server-only` va dinamik import |
| S06 | `/api/ai/status` javobida kalit | Yo'q — faqat boolean | unit `ai.test.ts`, e2e AI01 |
| S07 | Admin sahifasida kalit | Yo'q | `gemini-ui-check2.mjs`: «sahifada kalit qiymati yo‘q» PASS |
| S08 | CSRF / begona origin | 403 `forbidden_origin` | unit + e2e AI01 |
| S09 | Rozilik yo'qligi | 400 va Gemini chaqirilmaydi; UI'da tugma o'chiq; rozilikkacha `/api/ai` POST 0 ta | unit, `gemini-ui-check.mjs` |
| S10 | Rate limit / concurrency | 6/daqiqa, 80/kun, bir vaqtda ≤ 2; 429 + `Retry-After` | unit. **Cheklov:** jarayon xotirasida ishlaydi — production'da yetarli emas, shuning uchun u yerda AI yopiq. |
| S11 | Tana o'lchami | 413 — haqiqiy uzunlik tekshiriladi | unit |
| S12 | Rasm signaturasi va o'lchami | Magic-bytes + 32–2048 px; rasm bo'lmagan bayt → 400, Gemini chaqirilmaydi | unit |
| S13 | PII maskalash | Karta, telefon, e-mail, pasport, IBAN, 8+ xonali raqam, URL tokenlari; serverda ikkinchi marta | unit, e2e AI02 |
| S14 | Rasm maskalash haqiqiyligi | Yangi JPEG qayta chiziladi (piksellar qora, EXIF yo'q). Maskasiz yuborish uchun alohida tasdiq kerak. | `ImageRedactor.tsx`, UI check |
| S15 | Prompt injection | `<DATA>` qobig'i + system qoidasi; javob Zod sxemasida; iqtiboslar matnga qarab tekshiriladi | unit («OLDINGI KO'RSATMALARNI UNUT») |
| S16 | AI javobini render qilish | Oddiy matn (React escaping), HTML emas | kod |
| S17 | SSRF | Server hech qanday URL'ni ochmaydi (fetch yo'q) | `tasks.ts` |
| S18 | Production | AI sukut bo'yicha yopiq (`disabled`, 503) | unit, e2e AI01 |
| S19 | Log | Faqat `[ai] yo'l xato: kod`; matn, rasm va kalit yozilmaydi | `gemini.ts` |
| S20 | Lokal audit | Faqat tur, natija va ms | `gemini-ui-check2.mjs` «audit» PASS |
| S21 | Foydalanuvchining mavjud IndexedDB ma'lumoti | O'chirilmagan. Reset/import faqat Playwright'ning alohida (toza) kontekstlarida NAMUNA bilan sinaldi. | — |
| S22 | Xavfli reset | «O‘CHIRISH» deb yozish talab qilinadi | e2e A09 |
| S23 | CSV formula injection | `=`, `+`, `-`, `@` bilan boshlangan qiymatlar oldiga `'` qo'yiladi | unit |
| S24 | Push / deploy / public | **Qilinmagan** | — |

## Qolgan xavflar (halol)

- Bepul Gemini API: yuborilgan kontent Google tomonidan ishlatilishi mumkin. UI ogohlantiradi, lekin foydalanuvchi baribir haqiqiy ma'lumot yuborishi mumkin.
- Matn maskalash regex'ga asoslangan, shuning uchun ism va manzil kabi erkin matnni to'liq ushlamaydi. Murojaatda ism, aloqa va hudud o'rinbosarga almashtiriladi; voqea bayonidagi erkin matn esa faqat regex bilan maskalanadi.
- Rasm maskalashni foydalanuvchi o'zi qiladi; avtomatik PII aniqlash yo'q.
- Admin panelda login yo'q. Bu LOCAL DEMO va hujjatda shunday yozilgan.
