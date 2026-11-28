# V6 — yuklash va PDF testlari

NAMUNA fayllar `node scripts/make-fixtures.mjs` bilan yaratiladi va `tests/fixtures/generated/` ga yoziladi (gitignore). Real chek yoki shaxsiy rasm ishlatilmagan.

## 1. Yuklash

| Fayl | O'lcham | Kutilgan | Natija | Dalil |
|---|---|---|---|---|
| `namuna-landshaft-4032x3024.jpg` | 5,9 MB | Thumbnail ≤ 160 px, lightbox ekranga sig'adi, siljish yo'q | PASS: 86×86 px; 375 va 1440 da siljish yo'q; Esc yopadi | e2e V01 |
| `namuna-portret-3024x4032.jpg` | 12 Mpx | Grid'da ≤ 160 px | PASS | e2e V02 |
| `namuna-uzun-chek-1080x4200.png` | uzun | Kesilmaydi (`object-contain`) | PASS | e2e V02, V06 |
| `namuna-hujjat.pdf` | PDF | Rasm emas — ikonka; o'chirish | PASS | e2e V02 |
| `namuna-kvadrat-800.png` | QR yo'q | «QR-kod o‘qilmadi», boshqa rasm tanlash | PASS | e2e V05 |
| `qr-wifi.png`, `qr-tel.png`, `qr-matn.png` | QR | Turi: Wi-Fi, Telefon, Matn; havola bosilmaydi | PASS | e2e V05 |
| `qr-example.png` | QR URL | `https://example.com/` matn sifatida | PASS | capture skripti |
| `namuna-soxta.png` (aslida matn) | — | «rasm yoki PDF ga o‘xshamaydi» | PASS | e2e T04 |
| `virus.exe` | — | «qabul qilinmaydi» | PASS | e2e T04 |
| `namuna.heic` | — | HEIC uchun aniq yo'riqnoma | Kod bor (`sanitize.ts`), e2e'da sinalmagan — **NOT RUN** | — |
| 16 MB fayl | — | «15 MB dan katta» | Unit (hajm xabari) — e2e **NOT RUN** | — |

**Thumbnail:**
- Yuklashda bir marta yaratiladi (320 px WebP 0,82) va `attachments.thumb` ga saqlanadi. IndexedDB'da 3/3 thumb < 60 KB (V02).
- Asl blob o'zgarmaydi.
- Zaxira faylga thumbnail yozilmaydi; importdan keyin u lazy holda qayta yaratiladi.

**Tezlik:** 6 MB yuklash — 487 ms, long task 0 (`V6_PERFORMANCE_REPORT.md`).

## 2. PDF

| Tekshiruv | Natija | Dalil |
|---|---|---|
| A4 (595,28×841,89 pt), 20 mm hoshiya, `Sahifa N / M` | PASS | e2e T12–T13 (pdf.js matn) |
| O'zbek lotin (o‘, g‘, ʻ) va kirill (Ўзбекистон) | PASS | e2e T12–T13 |
| Ko'p sahifa (uzun matn) | PASS: > 1 sahifa | e2e T12–T13 |
| NAMUNA suv belgisi demo ishlarda | PASS | e2e T12–T13 |
| Fayl nomi `DalilBox_Murojaat_YYYY-MM-DD.pdf` | PASS | e2e T12–T13, V06; unit |
| «Ilova rasmlari bilan» (ixtiyoriy) | PASS: «Ilova 1:», «Ilova 2:», ≥ 3 sahifa | e2e V06 |
| Katta rasm sahifaga sig'adi, cho'zilmaydi | PASS: `fitInto` 5 ta o'lchamda (4032×3024, 3024×4032, 1080×4200, 800×800, 100×60) | unit `v6.test.ts` |
| Kichik rasm kattalashtirilmaydi (xira bo'lmasin) | PASS | unit |
| Progress («Ilova rasmlari tayyorlanmoqda: 1 / 2») | Kodda bor (`complaint-progress`); e2e'da ko'rinishi tasdiqlanmagan | — |
| AI qoralamasidan PDF | PASS (REAL, dev) | `docs/evidence/gemini/ai-qoralama.pdf` |

Namuna PDF'lar: `docs/evidence/v6/pdf/ilovali-murojaat.pdf`, `docs/evidence/v6/pdf/murojaat-kirill-uzun.pdf`. Ular faqat NAMUNA ma'lumotlardan iborat.

**Vizual render:** `node scripts/pdf-render.mjs <pdf> <papka>` — pdf.js PDF'ni Chrome ichida canvas'ga chizadi. Natija: `docs/evidence/v6/pdf/render/`.
- `ilovali-murojaat` — 3 sahifa: matn, 4032×3024 ilova va 1080×4200 uzun chek. Uzun chek sahifaga kesilmasdan va cho'zilmasdan sig'gan, NAMUNA suv belgisi va footer bor.
- `ai-qoralama` — 1 sahifa.

Ikkalasi ham ko'z bilan tekshirildi.
