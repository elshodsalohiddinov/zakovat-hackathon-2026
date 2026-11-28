# V6 funksional matritsa (T001–T040)

Sana: 28.11.2026.
- E2E: production build (`next start -p 3210`), Google Chrome, `npx playwright test` — **57/57 PASS**. Log: `docs/evidence/v6/e2e-final.log`, JSON: `docs/evidence/v6/e2e-results.json`.
- Unit: `npx vitest run` — **113/113 PASS**.

Holatlar: **PASS** — avtomatik test yoki skript bilan tasdiqlangan; **PASS (qo'lda)** — Chrome'da qo'lda yoki skript bilan, lekin CI testi yo'q; **QISMAN** — talabning bir qismi tasdiqlangan; **NOT RUN** — bajarilmagan.

| ID | Talab | Holat | Dalil |
|---|---|---|---|
| T001 | Bosh sahifa asosiy CTA → tekshiruv | PASS | e2e T01 |
| T002 | Ikkinchi CTA → yangi ish ustasi | PASS | e2e T01 (`hero-cta-cases` → `/dalillar/yangi`) |
| T003 | Auditoriya almashinuvi → filtrlangan holatlar | PASS | e2e T02. Eslatma: 4 ta preview emas, 10 ta plitka filtrlanadi (maket bo'yicha). |
| T004 | Mobil menyu: ochish → bosish → yopilish; Escape | PASS | e2e T01, M03, Q03 |
| T005 | Mavzu yorug'/qorong'i/tizim → reload | PASS | e2e M01–M05 |
| T006 | 10 ta holat sahifasi va 10 ta oldindan tanlangan yangi ish | PASS | e2e T02, T08, T09 (`?holat=`). `?scenario=` server prop sifatida qo'shilgan. |
| T007 | Holatlar: qidiruv, filtr, tartib, tozalash, natijasiz holat | PASS | e2e T02, X07, V07 |
| T008 | Chek JPG: thumbnail cheklangan va modal | PASS | e2e V01 (375 va 1440; ≤ 160 px; lightbox ekranga sig'adi; Esc) |
| T009 | Chek: mos / farq / ma'lumot yetmaydi | PASS | e2e V04, T03, T04; unit `v6.test.ts` (250000/150000 → «Farq: 100 000 UZS») |
| T010 | Hech bir natijada «bank tasdiqladi» yo'q | PASS | e2e T04 (body matni), V04 (limitations); AI promptida taqiq |
| T011 | QR: brauzerda o'qish, URL matn, avtomatik ochilmaydi | PASS | e2e T06, V05 (`raw-content` ichida `<a>` 0 ta) |
| T012 | QR bo‘lmagan rasm: xato; almashtirish/o‘chirish | PASS | e2e V05 (QR yo‘q rasm → «QR-kod o‘qilmadi», «Boshqa rasm») |
| T013 | Unicode, g'alati sxema, uzun path | PASS | e2e V05 (`javascript:`, `data:`, `file:`); unit (aralash yozuv, brend boshqa domenda) |
| T014 | SMS: o'zbek lotin, kirill va rus tilida izohlar | PASS | unit `v6.test.ts` (3 ta yozuv), e2e T07. Gemini: smoke — lotin va kirill (haqiqiy API) |
| T015 | Oddiy SMS: «xavfsiz kafolat» yo'q | PASS | unit, e2e T07; Gemini smoke «neytral» (belgi to'qilmadi) |
| T016 | Natija → ishga saqlash → reload → qayd bor | PASS | e2e T03, T07 |
| T017 | Usta: validatsiya, oldinga/orqaga, avtosaqlash | PASS | e2e T09, X08 |
| T018 | 3 rasm + 1 PDF → grid → lightbox → o'chirish | PASS | e2e V02 (3 ta 12 Mpx rasm + PDF; thumb ≤ 160 px; PDF ikonka; lightbox; o'chirish → 3 ta; IndexedDB'da thumb) |
| T019 | 3 ta voqea: qo'shish/tahrir/o'chirish, sana tartibi | PASS | e2e V09 (aralash sanalar → tartiblangan, reload, o'chirish), X03 (tahrir) |
| T020 | Checklist va status saqlanadi | PASS | e2e T10, X03 |
| T021 | Ish eksporti → toza brauzer → import | PASS | e2e T11, X06 (har test yangi kontekstda) |
| T022 | Buzilgan JSON import → xato, ma'lumot buzilmaydi | PASS | e2e T11; unit (`parseBackup`) |
| T023 | PDF: ko'rish/tahrir/eksport, matn, ko'p sahifa, A4 | PASS | e2e T12–T13 (pdf.js bilan matn: lotin + kirill, `Sahifa 1 / N`) |
| T024 | PDF ilovasida katta rasm kesilmaydi | PASS | e2e V06 (4032×3024 va 1080×4200 → 2 ta ilova sahifasi); unit `fitInto` (5 ta o'lcham) |
| T025 | Admin qo'llanma → ochiq sahifa yangilanadi | PASS | e2e A06 |
| T026 | Ochiq fikr formasi → admin fikrlar | PASS | e2e A08 |
| T027 | Admin raqamlari haqiqiy lokal sonlar | PASS | e2e A01 |
| T028 | Admin holat: qo'shish/tahrir/arxiv/tiklash | PASS | e2e A03 |
| T029 | Admin qoida → test-lab va ochiq tekshiruv o'zgaradi | PASS | e2e A04 |
| T030 | Shablon tahriri → yangi qoralama | PASS | e2e A05 |
| T031 | Manbalar CRUD → ochiq sahifa | PASS | e2e A07 |
| T032 | Import/eksport va ikki bosqichli reset (alohida kontekst) | PASS | e2e A09 («O‘CHIRISH» deb yozish, noto'g'ri so'zda tugma o'chiq), X06 |
| T033 | Audit admin o'zgarishlarini yozadi, maxfiy kirishni yozmaydi | PASS | e2e A10, V08 (CSV), Gemini UI check («matn yo‘q») |
| T034 | Barcha menyu va footer havolalari | PASS | e2e T01, T14, T15, X07, A12 |
| T035 | Bo'sh / xato / yuklanish / muvaffaqiyat holatlari | PASS | e2e T12b, T04, T11, A01; AI xato holatlari unit (no_key, 403, 413, 429, 502) |
| T036 | 11 ta admin sahifasi desktop/mobil, drawer | PASS | e2e A12, A13, Q01–Q02 (320–1440, gorizontal siljish yo'q), V08 |
| T037 | Kontrast, fokus, tab, modal Esc, 200% zoom | QISMAN | e2e Q03, M05, V01 (Esc). **200% zoom va kontrast o'lchovi — NOT RUN** (avtomatik test yo'q). |
| T038 | 8 MB rasm, 10 ta ish, takroriy amallar, jank yo'q | QISMAN | 6 MB rasm: long task 0 (`V6_PERFORMANCE_REPORT.md`); V02 3×12 Mpx. **10 ta ish + takroriy stress — NOT RUN**. |
| T039 | lint, typecheck, test, build | PASS | lint 0 xato · tsc 0 · vitest 113/113 · build OK |
| T040 | Lokal production smoke (`npm run start`) | PASS | Barcha e2e `next start` ustida; `scripts/v6-capture.mjs` va `v6-perf.mjs` ham shu yerda |

**Yakun:** 38 PASS, 2 QISMAN (T037, T038), 0 FAIL.
