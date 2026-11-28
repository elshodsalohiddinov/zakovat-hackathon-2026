# DalilBox — yakuniy hisobot (V4 + V5 + V6 + Gemini)

**Sana:** 2026-11-28
**Asos:**
- `docs/v6-brief/DalilBox_V6_MASTER_PROMPT_UZ.txt` va 13 ta skrinshot;
- `docs/DalilBox_V4_*.txt`, `docs/DalilBox_V5_*.txt`;
- `DalilBox_Gemini_API_INTEGRATSIYA_MASTER_PROMPT_UZ.txt`;
- foydalanuvchining bosh sahifa maketi.

Barcha raqamlar shu sanada haqiqatan bajarilgan buyruqlardan olingan. Bajarilmagan ishlar alohida yozilgan. Loyiha noldan qayta yozilmagan: o'zgarishlar mavjud V3 kodi ustida qilingan.

---

## 1. Xulosa

**Nima o'zgardi:**
- Interfeys maket asosida qayta qurildi: qorong'i header, hero, tezkor panel, rangli plitkalar.
- Asosiy «keng, qotadi» muammolari o'lchab tuzatildi:
  - CLS `/tekshiruv` 0,297 → 0;
  - 6 MB rasm preview 729×288 → 86×86 px;
  - sahifa balandliklari 13–44% qisqardi.
- Chek tekshiruvi 2 bosqichli bo'ldi va farq jadvali qo'shildi. Xavfli havola sxemalari va QR turlari endi tushuntiriladi.
- Murojaat: muharrir yonida A4 ko'rinish; PDF'ga rasm ilovalari qo'shish mumkin.
- Admin ixchamlashtirildi (11 bo'lim): mobil kartalar, «O‘CHIRISH» bilan tasdiqlash, 3 statusli fikrlar, audit CSV.
- **Gemini AI** server orqali, ixtiyoriy va faqat rozilik bilan ulandi. 4 ta funksiya **haqiqiy API bilan sinaldi**.

**13 ta skrinshotdagi muammolar:** barchasi tuzatildi — [docs/SCREENSHOT_AUDIT_V6.md](docs/SCREENSHOT_AUDIT_V6.md).

**Qolgan xavflar:**
- 200% zoom va kontrast avtomatik o'lchanmagan.
- Stress testi (10 ta ish) o'tkazilmagan.
- Lighthouse o'lchanmagan.
- Admin qoidalar sahifasi mobil'da uzunroq bo'ldi.
- AI limiter faqat bitta jarayon xotirasida ishlaydi, shuning uchun production'da AI yopiq.

## 2. Fayllar inventari

| Joy | Nima |
|---|---|
| `app/(public)/…` | 12 ta ochiq marshrut. `tekshiruv`, `dalillar/yangi`, `dalillar/[id]`, `murojaat` endi server `searchParams` bilan ishlaydi. |
| `app/admin/…` | 11 ta admin marshrut |
| `app/api/ai/{receipt,message,url,draft,status,health}/route.ts` | **Yangi**: 6 ta server route |
| `lib/ai/{schemas,redact}.ts`, `lib/ai/server/{config,guard,gemini,tasks}.ts` | **Yangi**: AI sxemalari, maskalash, himoya, SDK chaqiruvi |
| `features/ai/*` | **Yangi**: `AiParts`, `ImageRedactor`, `AiReceipt`, `AiMessage`, `AiUrl`, `AiDraft`, `GeminiAdmin`, `client`, `convert` |
| `components/common/Files.tsx`, `lib/image/thumb.ts`, `lib/pending-file.ts` | **Yangi**: thumbnail, lightbox, fayl qatori |
| `components/common/FilePreview.tsx` | **O'chirildi** (katta preview manbai) |
| `features/checks/*`, `features/cases/*`, `features/complaints/*`, `features/scenarios/*`, `features/home/*`, `features/admin-catalog/*` | Qayta yozildi yoki yangilandi |
| `scripts/` | `make-fixtures`, `v6-capture`, `v6-perf`, `pdf-render`, `gemini-diagnose`, `gemini-smoke`, `gemini-ui-check`, `gemini-ui-check2` |
| `tests/unit` | 5 fayl, **113 test** (yangi: `v6.test.ts`, `ai.test.ts`) |
| `tests/e2e` | 7 spec, **57 test** (yangi: `v6.spec.ts`) |

Jami ≈ 16 400 qator TS/TSX/MJS.

## 3. Sahifalar bo'yicha qayta dizayn

| Sahifa | Nima qilindi |
|---|---|
| Bosh sahifa | Maket: «Onlayn xaridlaringizni **xavfsiz qiling**», 3 ta CTA, original SVG illyustratsiya, 4 kartali tezkor panel, 5×2 plitka + persona, «Chekni tez tekshirish» kartasi (fayl tekshiruvga o'tadi), qadamlar, FAQ |
| Tekshiruv — chek | Stepper (chek → bank → natija), 88 px thumbnail + lightbox, «Qo‘shimcha maydonlar», natija jadvali (Mos / Farq / Solishtirilmadi + farq summasi), ixtiyoriy AI o'qish |
| Tekshiruv — havola/QR | Xavfli sxemalar, QR turi belgisi, havola bosilmaydi, ixtiyoriy AI izohi |
| Tekshiruv — xabar | 3 tadan keyin «Yana N ta», `details` ichida, ixtiyoriy AI tahlili (maskalangan preview) |
| Holatlar (10 ta) | «Qaysi holatga duch keldingiz?», mobil «Filtrlar» paneli, chiplar, «Yangilangan» tartibi, butun karta bosiladi. Holat sahifasidagi 3 ma'lumot bloki bitta kartaga birlashtirildi. |
| Ish | «Amallar» menyusi, 4 ko'rsatkich, dalil grid'i (2/3/4 ustun, lightbox, saqlangan thumbnail), NAMUNA faqat badge |
| Murojaat / PDF | Muharrir + A4 ko'rinish, AI qoralama (o'rinbosarlar bilan), «Ilova rasmlari bilan», `DalilBox_Murojaat_YYYY-MM-DD.pdf`, progress |

## 4. Admin — 11 bo'lim

| Bo'lim | Holat |
|---|---|
| Boshqaruv paneli | Haqiqiy lokal KPI; ixcham bo'sh grafik; tizim holati (IndexedDB, QR, PDF, qoidalar); «ulanmagan» qatori; namoyish rejasi yig'iladi |
| Holatlar, Qoidalar, Shablonlar, Qo'llanmalar, Manbalar | CRUD, nusxa, arxiv/tiklash, eksport/import; mobil'da karta ko'rinishi; ochiq saytga ta'siri e2e'da tasdiqlangan |
| Test laboratoriyasi | Lokal testlar + «Jonli API sinovi (mock emas)» bo'limi |
| Fikrlar | Yangi / Ko'rib chiqildi / Yopildi, javob qoralamasi (yuborilmaydi), eksport |
| Integratsiyalar | «Hozir lokal ishlaydi» / «Hali ulanmagan» guruhlari va Gemini kartasi: kalit bor/yo'q, model, oxirgi sinov, «Ulanishni sinash» (haqiqiy so'rov) |
| Sozlamalar | Ko'rinish, zaxira, NAMUNA, katalogni tiklash, «O‘CHIRISH» deb yozib reset |
| Audit | Qidiruv, filtrlar, 25 tadan sahifalash, JSON va CSV (formula injection himoyasi bilan) |

Admin — **LOCAL DEMO**: login yo'q, faqat shu brauzer ma'lumoti. Production darajasidagi admin emas.

## 5. Integratsiyalar haqiqati

| | Holat |
|---|---|
| IndexedDB, PDF, QR | Brauzerda ishlaydi |
| **Gemini API** | **Lokal dev'da ishlaydi.** Haqiqiy so'rovlar 28.11.2026 da yuborilgan. **Production'da yopiq.** |
| Bank / to'lov API | **Yo'q.** To'lovni tasdiqlash yo'q |
| Lokal OCR, reputatsiya bazasi (Safe Browsing / Web Risk) | Yo'q |
| Davlatga yuborish | Yo'q — foydalanuvchi PDF'ni o'zi topshiradi |
| Production admin va login | Yo'q |

Batafsil: [docs/INTEGRATIONS_STATUS.md](docs/INTEGRATIONS_STATUS.md).

### Gemini — majburiy savollarga javoblar

1. **Model:** `gemini-3.5-flash-lite`.
   - `scripts/gemini-diagnose.mjs` ro'yxati bo'yicha `gemini-2.5-flash` va `2.5-flash-lite` 404 qaytardi («no longer available to new users»).
   - `3.5-flash` 503 qaytardi («high demand»).
   - `3.8-flash` ishladi, lekin javob 214 s kutildi.
   - `3.5-flash-lite` ~0,7 s'da javob berdi; rasm va JSON sxemani qo'llaydi.
   - Model `GEMINI_MODEL` orqali almashtiriladi.
2. **Haqiqiy API chaqiruvi:** ha, 28.11.2026 da (Toshkent vaqti bilan taxminan 20:40–21:55), faqat NAMUNA ma'lumot bilan:
   - health;
   - 3 ta xabar (lotin, kirill, neytral);
   - havola;
   - NAMUNA chek rasmi;
   - murojaat qoralamasi.

   Bundan tashqari Chrome orqali UI sinovlari o'tkazildi. Jami taxminan 25–30 ta kichik so'rov.
3. **Ishlaydigan endpointlar:** `POST /api/ai/{receipt,message,url,draft,health}`, `GET /api/ai/status` — faqat dev'da (yoki `GEMINI_ENABLED_IN_PRODUCTION=true` bo'lsa).
4. **Ma'lumot qayerga ketadi:** brauzer → DalilBox serveri (Next.js) → Google Gemini API.
   - Faqat foydalanuvchi rozilik bergan va **maskalangan** ma'lumot yuboriladi.
   - DalilBox so'rovni saqlamaydi va logga yozmaydi.
   - Bepul tarifda Google kontentdan foydalanishi mumkin — UI buni ochiq aytadi.
5. **Kalit sizib chiqishi:** yo'q.
   - client bundle'da 0; server build va repo fayllarida 0;
   - git tarixida 0; `.env.local` git'dan chiqarilgan;
   - status javobi va admin HTML'da yo'q.
6. **Fallback:** ishladi. Production e2e'da AI yopiq, lokal tekshiruv to'liq ishladi (AI01). Kalit yo'q bo'lsa 503 `no_key` (unit).
7. **Responsive:**
   - e2e: 320, 360, 375, 390, 430, 768, 1024, 1280, 1440 px;
   - AI UI: 1440 va 375 px.
8. **Build va testlar:** lint 0 · typecheck 0 · unit 113/113 · build OK · e2e 57/57 · REAL smoke 9/9 · REAL UI 21/21 + 12/12.
9. **Nimalar YO'Q:** bankdan tasdiqlash, internet reputatsiyasi, davlatga yuborish, universal firibgarlik aniqlash.
10. **GitHub push va Vercel deploy QILINMAGAN.** Repo private qoldi, billing yoqilmagan.

## 6. PDF va rasm QA

- Rasmlar chegaralangan:
  - ro'yxatda 88 px; grid'da 128 px (≤ 160);
  - lightbox viewport ichida;
  - AI maskalash canvas'i ≤ 240 px.
- **PDF haqiqatan ochildi va chizildi:**
  - pdf.js bilan matn ajratildi (e2e T12–T13, V06);
  - pdf.js orqali Chrome'da canvas'ga render qilindi va sahifalar ko'z bilan tekshirildi: `docs/evidence/v6/pdf/render/`.
  - 1080×4200 px uzun chek sahifaga kesilmasdan sig'di; o'zbek lotin va kirill matni to'g'ri chiqdi.

Batafsil: [docs/V6_UPLOAD_PDF_TESTS.md](docs/V6_UPLOAD_PDF_TESTS.md).

## 7. Tezlik (oldin → keyin)

O'lchov usuli: `scripts/v6-perf.mjs` — production build, Chrome, 390 px, PerformanceObserver (LCP, CLS, long task, event duration). Lighthouse — **NOT MEASURED**.

| | Oldin | Keyin |
|---|---|---|
| `/tekshiruv` CLS | 0,297 | **0** |
| `/murojaat` CLS | 0,093 | 0,066 |
| Boshqa marshrutlar CLS | ≤ 0,079 | ≤ 0,087 (hammasi ≤ 0,1) |
| 6 MB rasm preview | 729×288 | **86×86** |
| 6 MB yuklashda long task | — | **0 ms** (V6 da topilgan 1649 ms regressiya tuzatildi) |
| Tab almashtirish | o'rtacha 96 ms | o'rtacha 98 ms (eng uzun hodisa 224 ms) |
| LCP | — | hamma marshrutda < 2,5 s; ba'zi cold qiymatlar oshgan (`V6_PERFORMANCE_REPORT.md`) |

## 8. Responsive va a11y

| Tekshiruv | Holat |
|---|---|
| 320–1440 px, 12 marshrut + admin, gorizontal siljish yo'q (yorug' va qorong'i) | PASS (e2e Q01–Q02, M05) |
| Skip-link, fokus, mobil tugmalar ≥ 44 px | PASS (e2e Q03) |
| Modal va lightbox: Esc, fokus qaytishi | PASS (e2e V01, M03) |
| `prefers-reduced-motion` | Kodda bor; avtomatik test yo'q |
| Kontrast o'lchovi, 200% zoom | **NOT RUN** |

## 9. Buyruqlar va natijalar

| Buyruq | Exit | Natija |
|---|---|---|
| `npm run lint` | 0 | 0 xato, 0 ogohlantirish |
| `npm run typecheck` | 0 | 0 xato |
| `npm test` | 0 | **113 PASS / 0 FAIL** |
| `npm run build` | 0 | OK |
| `npx playwright test` | 0 | **57 PASS / 0 FAIL / 0 skip** (6,9 daq.) |
| `node scripts/gemini-smoke.mjs http://localhost:3001` | 0 | 9/9 kutilgan |
| `node scripts/gemini-ui-check.mjs …`, `gemini-ui-check2.mjs …` | 0 | 21/21, 12/12 |

**V6 T001–T040:** 38 PASS, 2 QISMAN (T037, T038), 0 FAIL — [docs/V6_FUNCTIONAL_MATRIX.md](docs/V6_FUNCTIONAL_MATRIX.md).

**Testlar topgan va tuzatilgan xatolar:**
- yopiq AI bo'limi 1,6 s long task berardi;
- admin integratsiyalar 320 px'da 2 px siljish berardi;
- qoralamada `[SANA]` o'rinbosari to'ldirilmasdi;
- qonun moddasi aniqlagichi `333-moddasiga` shaklini ushlamasdi;
- dev serverda qayta yuklanish sikli bor edi;
- bosh sahifa LCP elementi noto'g'ri tanlanardi (hero animatsiyasi sababli).

## 10. Skrinshotlar

- **Oldin:** `docs/evidence/v6/before/` — 25 PNG + `heights.json` + `perf-prod.json` + `perf-dev.json`.
- **Keyin:** `docs/evidence/v6/after/` — 25 PNG + `heights.json` + `perf-prod.json`.

Har ikkisida bir xil nomlar: `home-375.png`, `home-1440-dark.png`, `tekshiruv-chek-upload-1440.png`, `ish-dalillar-3rasm-375.png`, `admin-1440.png` va hokazo.

- **Gemini:** `docs/evidence/gemini/` — `ai-chek-desktop.png`, `ai-chek-maska-mobile.png`, `ai-xabar-desktop.png`, `ai-qoralama-desktop.png`, `admin-gemini.png`.
- **e2e skrinshotlari:** `docs/evidence/screenshots/`.

## 11. Git

- Lokal commit qilindi (pastda).
- **Push qilinmagan, Vercel'ga deploy qilinmagan, repo visibility o'zgartirilmagan (private).**
- `.env.local` commit'ga kirmagan.

## 12. Qolgan to'siqlar (da'vosiz)

- T037: kontrast o'lchovi va 200% zoom — NOT RUN.
- T038: 10 ta ish bilan stress testi — NOT RUN.
- Lighthouse — NOT MEASURED.
- HEIC va 16 MB fayl holatlari e2e'da sinalmagan (kodda bor).
- Gemini chekining bo'sh, xira va 0 summali REAL holatlari — kvotani tejash uchun NOT RUN.
- AI uchun do'kon profili (seller description) alohida ekrani yo'q.
- PDF chekni AI'ga yuborish yo'q (faqat JPEG/PNG).
- Production uchun AI'ga autentifikatsiya va Redis/KV limiter kerak. Ular yo'q, shuning uchun production'da AI yopiq.
- Ruscha interfeys yo'q («tayyorlanmoqda»).

## 13. Qanday tekshirish (lokal)

Dev server ishga tushirilgan: **http://localhost:3001**. U `.env.local` ni o'qiydi, shuning uchun AI dev'da ishlaydi.

| Nima | URL |
|---|---|
| Ochiq sayt | http://localhost:3001/ |
| Tekshiruv (chek / havola / xabar) | http://localhost:3001/tekshiruv?tab=chek |
| Holatlar | http://localhost:3001/holatlar |
| Dalillarim | http://localhost:3001/dalillar |
| Murojaat | http://localhost:3001/murojaat |
| Admin (LOCAL DEMO) | http://localhost:3001/admin |
| Gemini holati va sinovi | http://localhost:3001/admin/integratsiyalar |

Production rejimida tekshirish: `npm run build && npx next start -p 3210` (bu rejimda AI yopiq).

## 14. 3 daqiqalik demo (sinalgan oqim)

1. **Sotuvchi (60 s):**
   - Tekshiruv → Chek → «Namuna bilan to‘ldirish» → Keyingi → «Ha, ko‘rdim», bankda 150 000 → Solishtirish → «Farq aniqlandi, Farq: 100 000 UZS» (e2e V04).
   - Ixtiyoriy: «AI bilan chekni o‘qish» → bir joyni qora bilan yopish → rozilik → «Maydonlarga qo‘yish» (dev, haqiqiy Gemini).
2. **Xaridor (60 s):**
   - Holatlar → «Pul to‘landi, mahsulot kelmadi» → Namuna → Saqlash → ish sahifasi (dalil grid'i) → Murojaat / PDF.
   - Ixtiyoriy: «AI bilan qoralama» → Tasdiqlash → `DalilBox_Murojaat_….pdf` (e2e T08, T12–T13, V06).
3. **Xabar (40 s):** namuna «bank xodimi» → belgilar → ixtiyoriy AI tahlili (iqtiboslar matndan) → dalilga saqlash (e2e T07).
4. **Admin (20 s):** Integratsiyalar → Gemini «Ulanishni sinash» → «ISHLAYAPTI · ms» (dev).

## 15. Qo'lda vizual qabul ro'yxati

- [ ] Bosh sahifa 1440 va 375 da maketga mos (header, hero, tezkor panel, plitkalar, o'ngdagi chek kartasi).
- [ ] «UZ» menyusi: Tizim, Yorug‘, Qorong‘i; ruscha o'chiq.
- [ ] Katta rasm yuklanganda kichik thumbnail chiqadi, bosilganda lightbox ochiladi.
- [ ] Chekda farq jadvali ko'rinadi; hech joyda «bank tasdiqladi» yozuvi yo'q.
- [ ] AI bo'limi yopiq turadi; rozilik bo'lmasa tugma o'chiq; natijada «Gemini AI taxmini» belgisi bor.
- [ ] Murojaatda A4 ko'rinish va PDF; ilova rasmlari sahifaga sig'adi.
- [ ] Admin: bitta qatorli LOCAL DEMO; mobil'da jadval kartalarga aylanadi.
- [ ] Qorong'i rejimda matn o'qiladi.

---

Barcha hujjatlar ro'yxati: [README.md](README.md) → «Hujjatlar». Gemini: `docs/GEMINI_*.md`. V6: `docs/V6_*.md`, `docs/SCREENSHOT_AUDIT_V6.md`. V4/V5 nomli hujjatlar ham `docs/` da.
