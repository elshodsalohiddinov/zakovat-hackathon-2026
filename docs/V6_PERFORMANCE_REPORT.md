# V6 — tezlik va barqarorlik hisoboti

O'lchov: `node scripts/v6-perf.mjs http://localhost:3210 …`.
- Muhit: production build (`next start`), o'rnatilgan Google Chrome (Playwright `channel: "chrome"`), mobil viewport 390 px, Windows 10.
- Har marshrut ikki marta o'lchandi: «cold» (yangi kontekst) va «warm».
- Bitta o'lchov seriyasi — shovqin bor (±100–300 ms). Lighthouse **o'lchanmagan**.
- Xom ma'lumot: `docs/evidence/v6/before/perf-prod.json`, `docs/evidence/v6/after/perf-prod.json`.

## 1. Asosiy tuzatishlar (sabab → natija)

| ID | Muammo | Sabab | Tuzatish | Oldin | Keyin |
|---|---|---|---|---|---|
| PERF-001 | `/tekshiruv` CLS | `useSearchParams` + Suspense: skeleton kontent bilan almashadi | Server `searchParams` prop (tekshiruv, ish ustasi, ish sahifasi, murojaat) | **0,297** | **0** |
| PERF-001 | `/murojaat` CLS | Xuddi shu | Xuddi shu + skeleton balandligi | 0,093 | 0,066 |
| PERF-002 | 6 MB rasm preview | Asl rasm to'liq o'lchamda chiziladi | 320 px thumbnail (bir marta), 88 px ko'rinish, lightbox | preview **729×288** | **86×86** |
| PERF-002b | 6 MB rasm yuklash (V6 davomida topilgan regressiya) | Yopiq AI bo'limi ham `ImageRedactor`ni mount qilib, 1600 px rasmni dekod va kodlardi | AI bo'limi ichi faqat ochilganda yaratiladi | 2781 ms, long task **1649 ms** | **487 ms, long task 0** |
| PERF-003 | Ishlar ro'yxatidagi fayl sonlari | Barcha dalil yozuvlari (blob bilan) o'qilardi | `orderBy("caseId").keys()` | — | faqat kalitlar |
| PERF-005 | PDF eksport | Shrift embed + rasm ilovalari | Rasmlar 1600 px gacha kichraytiriladi; progress matni | 426 ms (ilovasiz) | 474–869 ms (ilovalar bilan, eng uzun long task 224 ms) |

## 2. Marshrutlar (production, 390 px)

| Marshrut | CLS oldin → keyin | LCP cold | LCP warm | JS (KB, cold) |
|---|---|---|---|---|
| `/` | 0 → 0 | 1040 → 1340 | 204 → 312 | 377 → 160 |
| `/tekshiruv` | **0,297 → 0** | 168 → 636 | 176 → 356 | 233 → 105 |
| `/holatlar` | 0,029 → 0,002 | 172 → 368 | 224 → 216 | 250 → 132 |
| `/holatlar/mahsulot-kelmadi` | 0 → 0 | 400 → 496 | 280 → 316 | 77 → 125 |
| `/dalillar` | 0 → 0 | 200 → 348 | 188 → 188 | 178 → 170 |
| `/murojaat` | 0,093 → 0,066 | 196 → 280 | 160 → 192 | 277 → 396 |
| `/admin` | 0,079 → 0,087 | 256 → 1000 | 184 → 204 | 229 → 172 |
| `/admin/qoidalar` | 0 → 0 | 324 → 352 | 304 → 564 | 119 → 132 |

**Halol izoh:**
- Barcha CLS ≤ 0,1 va barcha LCP < 2,5 s, ya'ni web.dev bo'yicha «yaxshi» chegarada.
- Lekin ba'zi cold LCP qiymatlari oldingidan yuqori. `/tekshiruv` ga 3 ta AI bo'limi va server `searchParams` (dinamik render) qo'shildi.
- `/admin` cold LCP qiymati 1000 ms — bitta o'lchov, warm'da 204 ms.
- Shovqinni kamaytirish uchun ko'p martalik o'rtacha o'lchov qilinmagan.
- Bosh sahifadagi LCP elementi kichik «Chekni tekshirish» yozuvi bo'lib chiqqan edi: hero matni `opacity: 0` animatsiyasidan boshlanardi. Hero matnidan animatsiya olib tashlandi.

## 3. Amallar

| Amal | Oldin | Keyin |
|---|---|---|
| 6 MB JPEG yuklash | 107 ms, preview 729×288 | 487 ms (thumbnail yaratish bilan), preview 86×86, long task 0 |
| Tab almashtirish (9 marta) | o'rtacha 96 ms, max 186 | o'rtacha 98 ms, max 230; eng uzun hodisa 224 ms |
| 5000 belgili xabar tahlili | 102 ms | 113–267 ms (natija kartalari ko'proq) |
| PDF eksport | 426 ms | 474–869 ms (ilova rasmlari bilan) |

## 4. Sahifa balandligi (sahifa qancha uzun)

`docs/evidence/v6/{before,after}/heights.json` dan:

| Sahifa | 375 px oldin → keyin | 1440 px oldin → keyin |
|---|---|---|
| Bosh sahifa | 5941 → 4132 (−30%) | 2770 → 1977 (−29%) |
| Holatlar | 4557 → 2933 (−36%) | 2075 → 1550 (−25%) |
| Chek + 6 MB rasm | 3493 → 2212 (−37%) | 2026 → 1379 (−32%) |
| Xabar natijasi | 4090 → 2881 (−30%) | 2313 → 1618 (−30%) |
| Ish + 3 rasm | 3712 → 2077 (−44%) | 2090 → 1194 (−43%) |
| Admin panel | 1865 → 1613 (−14%) | 960 → 984 (+3%) |
| **Admin qoidalar** | **2328 → 5320 (+128%)** | 1716 → 1720 |

**Admin qoidalar (mobil) uzaygan:** oldin jadval 720 px kenglikda bo'lib, yon tomonga aylantirish talab qilardi. Endi har bir qoida ~246 px kartada to'liq o'qiladi. Bu ataylab qilingan almashinuv: gorizontal siljish yo'q, lekin sahifa uzunroq.

## 5. Dev rejim haqida

`npm run dev` har bir marshrutni birinchi ochilganda kompilyatsiya qiladi; birinchi ochilish 0,6–1,2 s olishi mumkin.

V6 davomida dev serverda **qayta yuklanish sikli** kuzatildi (8 soniyada ~45 navigatsiya). U parallel ishlayotgan Playwright `test-results/` ga yozganidan keyin ham davom etdi. Dev server `.next/dev` tozalanib qayta ishga tushirilgach, sikl yo'qoldi (2 navigatsiya: yuklash + Next router `replaceState`). Production'da HMR yo'q, shuning uchun bu muammo u yerda bo'lmaydi.

Namoyish uchun tavsiya: `npm run build && npm start`.
