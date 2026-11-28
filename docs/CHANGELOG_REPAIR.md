# CHANGELOG — V4/V5/V6 ta'mir va Gemini integratsiyasi (28.11.2026)

Loyiha noldan qayta yozilmagan. O'zgarishlar mavjud V3 kodi ustida qilingan. Push va deploy qilinmagan.

## Tuzatildi (xatolar)
- **CLS 0,297 → 0** (`/tekshiruv`) va 0,093 → 0,066 (`/murojaat`): `useSearchParams` + Suspense o'rniga server `searchParams` (tekshiruv, ish ustasi, ish sahifasi, murojaat).
- **Katta rasm preview** 729×288 → 86×86. Eski `FilePreview` o'chirildi; o'rniga `Thumb`, `FileRow` va `Lightbox` keldi. Thumbnail yuklashda bir marta yaratiladi.
- **Chek natijasi:** farq summasi va solishtiruv jadvali qo'shildi (Summa / Sana / ID — Mos / Farq / Solishtirilmadi). Natija nomlari aniqlashtirildi: «Qo‘lda kiritilgan ma’lumotlar mos», «Farq aniqlandi», «Tekshirish uchun ma’lumot yetmaydi».
- **`javascript:`, `data:`, `file:`, `chrome:`** endi tushuntiriladi (`url-dangerous-scheme`).
- **QR turlari:** havola, telefon, Wi-Fi, e-mail, SMS, kontakt, joylashuv va matn. BarcodeDetector ishlatiladi, bo'lmasa jsQR.
- **`?scenario=`** ish ustasida ishlaydi.
- **NAMUNA** endi sarlavha va qiymatlardan olib tashlangan, faqat badge sifatida ko'rinadi.
- **Ishlar ro'yxati:** fayl sonini hisoblash uchun endi faqat indeks kalitlari o'qiladi.
- **Vaqt solishtiruvi:** bo'sh vaqt `NaN` bermaydi.
- **Admin integratsiyalar** 320 px'da 2 px gorizontal siljish berardi — tuzatildi.
- **Yopiq AI bo'limi** 6 MB rasmda 1,6 s long task berardi (V6 davomida topilgan) — tuzatildi.
- **Bosh sahifa LCP:** hero matni `opacity: 0` animatsiyasidan chiqarildi.

## Yangi
- **Dizayn:** maket asosidagi bosh sahifa; qorong'i header; «UZ» menyusi (til + rang rejimi); rangli holat plitkalari; V6 tokenlari.
- **Tekshiruv markazi:** 3 ta tab-karta, bitta ixcham ogohlantirish, 7/12 + 5/12 joylashuv, yordam kartasi. Chek 2 bosqichda tekshiriladi.
- **Natija:** «Nima aniqlandi / Nima tekshirilmadi / Nima qilish kerak», 3 tadan keyin «Yana N ta».
- **Holatlar:** mobil «Filtrlar» paneli, toifa chiplari, «Yangilangan» tartibi, sarlavha «Qaysi holatga duch keldingiz?».
- **Ish sahifasi:** «Amallar» menyusi, 4 ko'rsatkichli qator, dalil grid'i (2/3/4 ustun) va lightbox.
- **Murojaat:** muharrir + A4 ko'rinish; «Ilova rasmlari bilan» PDF; fayl nomi `DalilBox_Murojaat_YYYY-MM-DD.pdf`.
- **Admin:**
  - 236 px sidebar, 1 qatorli LOCAL DEMO banneri;
  - ixcham panel, yig'iladigan namoyish rejasi;
  - mobil jadval-kartalar;
  - «O‘CHIRISH» deb yozib tasdiqlash;
  - fikrlar uchun 3 status;
  - audit uchun CSV va sahifalash;
  - integratsiyalar 2 guruhga ajratildi.
- **Gemini AI (ixtiyoriy, rozilik bilan):**
  - chekni o'qish (piksel maskalash bilan), xabar tahlili, havola izohi va murojaat qoralamasi;
  - admin'da holat kartasi va haqiqiy ulanish sinovi;
  - 6 ta server route; production'da AI yopiq.
- **Testlar:**
  - unit 63 → **113**;
  - e2e 46 → **57**: yangi `v6.spec.ts` va mavjud testlar yangi UI'ga moslashtirildi;
  - Gemini real smoke va UI skriptlari.
- **Skriptlar:** `make-fixtures`, `v6-capture`, `v6-perf`, `gemini-diagnose`, `gemini-smoke`, `gemini-ui-check`, `gemini-ui-check2`.

## Ma'lum qolgan ishlar
- 200% zoom va kontrast o'lchovi avtomatlashtirilmagan.
- 10 ta ish bilan stress testi o'tkazilmagan.
- Lighthouse o'lchanmagan.
- Admin qoidalar sahifasi mobil'da uzunroq (2328 → 5320 px) — gorizontal siljish evaziga.
- HEIC va 16 MB fayl holatlari e2e'da sinalmagan.
