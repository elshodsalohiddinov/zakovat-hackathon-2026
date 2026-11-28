# V6 progress log

Asosiy topshiriq: `docs/v6-brief/DalilBox_V6_MASTER_PROMPT_UZ.txt` (V4: `docs/DalilBox_V4_*.txt`, V5: `docs/DalilBox_V5_*.txt` — V6 ularni qamraydi).
Qo'shimcha: foydalanuvchi 2026-11-28 da bosh sahifa uchun maket rasmini yubordi (qorong'i header+hero, 3 pill CTA,
noutbuk+chek+QR illyustratsiya, hero ustiga chiqqan 4 ta tezkor amal paneli, 5x2 rangli holat plitkalari,
o'ngda «Chekni tez tekshirish» kartasi). Maket yo'nalish sifatida olinadi, quyidagi halollik moslashuvlari bilan:
- «DalilBox AI» → «DalilBox» (keyinroq ixtiyoriy Gemini qo'shildi, lekin brend nomi o'zgarmadi); «Kirish» → «Dalillarim» (login yo'q);
- «UZ» → til+rang rejimi menyusi (faqat o'zbekcha faol, ruscha «tayyorlanmoqda» — disabled);
- «ma'lumotlarni o'qib…», «xavfsiz» darajasi → «solishtiradi», «mos / farq bor / ma'lumot yetarli emas»;
- chekdagi yashil «✓» o'rniga lupa (tasdiqlangan chek taassurotini bermaslik uchun).

## Faza holati
| Faza | Holat | Izoh |
|---|---|---|
| F0 audit + baseline | Bajarildi | fixtures, perf dev/prod, 25 ta «before» skrinshot, REPAIR_AUDIT |
| F1 core bug | Bajarildi | CLS, preview, URL sxemalar, QR turlari, chek farqi, `?scenario=` |
| F2 design system | Bajarildi | tokenlar, header, «UZ» menyusi, plitkalar |
| F3 home + holatlar | Bajarildi | maket asosida |
| F4 checker | Bajarildi | 2 bosqichli chek + jadval, natija 3 blokli |
| F5 cases + upload | Bajarildi | thumbnail, lightbox, grid, «Amallar» |
| F6 murojaat + PDF | Bajarildi | A4 ko'rinish, ilova rasmlari, fayl nomi |
| F7 admin | Bajarildi | banner, panel, mobil kartalar, reset, fikrlar, audit CSV |
| F8 perf + a11y | Bajarildi (qisman: 200% zoom va kontrast o'lchanmagan) | V6_PERFORMANCE_REPORT |
| F9 tests | Bajarildi | unit 113/113, e2e 57/57 |
| F10 docs + demo | Bajarildi | FINAL_REPORT, barcha V4/V5/V6 hujjatlari |
| Gemini P0–P8 | Bajarildi (P3: do'kon profili uchun alohida ekran yo'q) | GEMINI_* hujjatlar |

## Jurnal
- F0: `scripts/make-fixtures.mjs` (NAMUNA fayllar: 4032x3024 JPEG 5.9MB, 3024x4032, uzun chek PNG, WebP, PDF, buzilgan, soxta, HEIC, 4 QR).
  `scripts/v6-perf.mjs` dev (3001) o'lchovi: `docs/evidence/v6/before/perf-dev.json`. Topilma: 6MB rasm preview 729x288px (PERF/UX).
- Benchmark tadqiqoti fon agentiga berildi → `docs/GLOBAL_BENCHMARK.md`.
- F1–F7: kod qayta yozildi (checker, cases, murojaat, admin). `FilePreview` o'chirildi.
- F9: eski e2e testlar yangi UI'ga moslashtirildi; `v6.spec.ts` (V01–V09, AI01–AI02) qo'shildi.
- Benchmark foydalanuvchi so'rovi bilan agentsiz, WebSearch orqali qilindi → `GLOBAL_BENCHMARK.md`.
- Gemini: `.env.local` yaratildi va ochildi; foydalanuvchi kalitni o'zi qo'ydi.
  - Diagnostika: `2.5-*` → 404 (yangi foydalanuvchilarga yopiq) → `gemini-3.5-flash-lite`.
  - Real smoke: 9/9; UI: 21/21 + 12/12.
- Topilgan va tuzatilgan regressiyalar:
  - yopiq AI bo'limi rasm dekod qilardi (1,6 s long task);
  - admin integratsiyalar 320 px'da 2 px siljish;
  - qoralamadagi `[SANA]` o'rinbosari to'ldirilmasdi;
  - qonun moddasi aniqlagichi `333-moddasiga` shaklini ushlamasdi;
  - dev qayta yuklanish sikli.
