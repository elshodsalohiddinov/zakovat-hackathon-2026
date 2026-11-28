# Gemini integratsiyasi — test matritsasi

Sana: 28.11.2026. Model: `gemini-3.5-flash-lite`. Haqiqiy API sinovlari faqat **NAMUNA** (to'qilgan) ma'lumot bilan, lokal dev server (`http://localhost:3001`) orqali o'tkazildi.

| Belgi | Ma'nosi |
|---|---|
| **REAL** | Haqiqiy Gemini API chaqirildi |
| **MOCK** | Unit testda SDK almashtirilgan |
| **E2E** | Production build, AI yopiq (deterministik) |
| **UI** | Haqiqiy Chrome + haqiqiy API (`scripts/gemini-ui-check*.mjs`) |

Dalillar: `docs/evidence/gemini/` — `smoke.json`, `ui-check.json`, `ui-check2.json`, skrinshotlar va `ai-qoralama.pdf`.

## A — Konfiguratsiya va sir

| Tekshiruv | Holat | Qanday |
|---|---|---|
| `.env.local` rootda yaratildi va VS Code'da ochildi | PASS | `code --reuse-window …\.env.local` |
| Kalitni foydalanuvchi o'zi kiritdi (chat orqali emas) | PASS | Faqat boolean tekshirildi: kalit bor; format `AQ.`; qo'shtirnoq yoki bo'sh joy yo'q |
| Git'dan chiqarilgan | PASS | `git check-ignore`, `git ls-files` = 0, git tarixida 0 |
| Kalit yo'q bo'lsa ilova yiqilmaydi | PASS | MOCK (`no_key` → 503), UI matni «Gemini kaliti sozlanmagan» |
| Production'da sukut bo'yicha yopiq | PASS | MOCK + E2E AI01 (`enabled: false`, 503) |

## B — Server integratsiyasi

| Tekshiruv | Holat | Qanday |
|---|---|---|
| SDK `@google/genai` 3.6.1, faqat serverda | PASS | `server-only`; `.next/static` da SDK va endpoint 0 |
| Model haqiqatan mavjud | PASS (REAL) | `scripts/gemini-diagnose.mjs`: `2.5-*` → 404 («new users»), `3.5-flash-lite` → OK |
| Matn smoke | PASS (REAL) | health 1268 ms; xabar 1033–3463 ms |
| Multimodal (chek rasmi) | PASS (REAL) | NAMUNA chek PNG → summa 250000, sana, TX-0001, holat; 3872 ms |
| 401/403/404/429/5xx/timeout xaritasi | PASS (MOCK) | `mapProviderError` + route 429 + `Retry-After: 60`; haqiqiy 404 (`model_not_found`) dev'da kuzatildi |
| Javob Zod bilan tekshiriladi | PASS (MOCK) | noto'g'ri JSON → 502 `bad_output` |
| Brauzer, tarmoq yoki logda sir yo'q | PASS | Bundle skani; status javobi; admin HTML'da kalit yo'q (UI) |

## C — Chek

| Tekshiruv | Holat |
|---|---|
| Rasm yuklash, maskalash (chizish + tez tugmalar), preview (≤ 240 px) | PASS (UI desktop + mobil) |
| Rozilikka qadar `/api/ai` so'rovi 0 ta | PASS (UI) |
| Rozilik bilan JSON maydonlar | PASS (REAL/UI) |
| Bank tasdig'i da'vosi yo'q | PASS — natija ostida «Rasmdan o‘qish to‘lov bo‘lganini isbotlamaydi» |
| Maydonlar tahrirlanadi («Maydonlarga qo‘yish» → oddiy inputlar) | PASS (UI) |
| Qo'lda kiritish AI'siz ishlaydi | PASS (E2E T03, T04, V04) |
| Mos va farq holatlari (AI maydonlari bilan) | PASS (UI: AI 250000 + bank 150000 → «Farq: 100 000 UZS») |
| Ishga saqlash | PASS (E2E T03 — umumiy oqim) |
| Bo'sh, xira, noto'g'ri til va 0 summali chek namunalari | **NOT RUN** (REAL): kvotani tejash uchun faqat 1 ta chek rasmi yuborildi. 0 summa uchun lokal solishtirish unit testda bor. |

## D — Xabar

| Tekshiruv | Holat |
|---|---|
| O'zbek lotin, shubhali | PASS (REAL): 2 belgi, iqtiboslar matndan |
| O'zbek kirill / rus aralash | PASS (REAL): 2 belgi, kirill iqtiboslar aynan |
| Neytral xabar — soxta ishonch yo'q | PASS (REAL): 0 belgi, «xavfsizlik kafolati emas» |
| Iqtibos matnda bormi | PASS (MOCK: to'qilgan iqtibos olib tashlanadi + ogohlantirish) |
| PII yuborilmaydi | PASS (MOCK: so'rovda `[KARTA]`; E2E AI02 preview) |
| Lokal qoidalar zaxira sifatida | PASS (E2E AI01: AI yopiq, lokal natija bor) |
| Dalilga saqlash | PASS (kod va `SaveToCaseDialog` qayta ishlatilgan); REAL saqlash bosilmagan — **qisman** |

## E — Havola va QR

| Tekshiruv | Holat |
|---|---|
| PNG QR brauzerda o'qiladi | PASS (E2E T06, V05) |
| QR avtomatik ochilmaydi | PASS (E2E: `<a>` 0) |
| Host ajratiladi va «Domenni nusxalash» | PASS (UI: token va login tozalandi) |
| Server begona domenni fetch qilmaydi | PASS (kod: `tasks.ts` da fetch yo'q) |
| «Internetda tekshirildi» degan da'vo yo'q | PASS (REAL javob `notChecked`: «internetda tekshirilmadi») |
| AI natijasi belgilangan | PASS («Gemini AI taxmini» belgisi) |

## F — Qoralama va PDF

| Tekshiruv | Holat |
|---|---|
| Ish → AI qoralama, o'rinbosarlar bilan | PASS (REAL/UI: so'rovda ism va qabul qiluvchi yo'q) |
| Tahrir va tasdiq | PASS (UI: «Muharrirga qo‘yish» → tasdiq → PDF) |
| A4 PDF o'qiladi | PASS (UI: `%PDF-`, `DalilBox_Murojaat_2026-11-28.pdf`); E2E T12–T13 (matn ajratish) |
| Uzun o'zbekcha matn, o‘/g‘, kirill | PASS (E2E T12–T13) |
| Rasm ilovasi to'g'ri sig'adi | PASS (E2E V06, unit `fitInto`) |
| To'qilgan qonun moddasi yo'q | PASS (REAL: modda yo'q; MOCK: aniqlagich `333-moddasiga` ni topadi) |
| AI'siz deterministik qoralama | PASS (E2E T12–T13 «Qoralamani yaratish») |

## G — Admin va UX

| Tekshiruv | Holat |
|---|---|
| Integratsiyalar holati halol | PASS (UI: «Kalit sozlangan», «Shu muhitda yoqilgan»; E2E A11: production'da tugma o'chiq) |
| Admin xom kalitni ko'rsatmaydi | PASS (UI) |
| Test-lab: jonli va mock farqlangan | PASS — «Jonli API sinovi (mock emas)» yorlig'i; unit testlar alohida |
| 11 ta admin havolasi | PASS (E2E A12, A13) |
| 10 ta holat kartasi | PASS (E2E T02, T08) |
| 320/375/768/1440 da gorizontal siljish yo'q | PASS (E2E Q01–Q02; UI mobil 375) |
| Rasm UI'ni cho'zmaydi | PASS (UI: canvas ≤ 240 px, siljish 0) |
| Bloklovchi render yo'q | PASS: yopiq AI bo'limi hech narsa mount qilmaydi (long task 1649 → 0 ms) |
| Yorug' va qorong'i kontrast | QISMAN (E2E M05 skrinshotlar; kontrast o'lchanmagan) |
| Konsolda xato yo'q | PASS (UI 3/3, E2E T15, A13) |

## H — Build

| Buyruq | Natija |
|---|---|
| `npm run lint` | 0 xato, 0 ogohlantirish |
| `npm run typecheck` | 0 xato |
| `npm test` (Vitest) | **113/113** (24 tasi AI mock) |
| `npm run build` | OK; 6 ta `/api/ai/*` route |
| `npx playwright test` | **57/57** (2 tasi AI — production xulqi) |
| REAL smoke | 8/8 kutilgan natija (`scripts/gemini-smoke.mjs`) |
| REAL UI | 21/21 + 12/12 |
