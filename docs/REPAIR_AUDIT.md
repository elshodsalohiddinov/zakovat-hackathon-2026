# Repair audit (V4 R0 / V6 F0)

## Muhit va o‘lchov usuli

| | |
|---|---|
| Sana | 2026-11-28 |
| Boshlang‘ich commit | `9a37862` |
| Brauzer | Google Chrome (Playwright, `channel: chrome`) |
| Serverlar | Dev (`next dev`, 3001-port) va production (`next build` + `next start`, 3210-port) |
| «Oldin» dalillari | `docs/evidence/v6/before/` — 25 ta skrinshot, `heights.json`, `perf-dev.json`, `perf-prod.json` |
| Bir xil ma’lumot | Ikkala holat bir xil sintetik NAMUNA fayllar bilan sinaldi: `scripts/make-fixtures.mjs` |

**Muhim xulosa:** foydalanuvchi yuborgan 13 ta skrinshotdan 9 tasi oldingi `docs/evidence/screenshots/` fayllari bilan baytma-bayt bir xil (sha256 mos keladi). Qolgan 4 tasi o‘sha uzun skrinshotlarning 2048px balandlikka kichraytirilgan nusxasi. Demak, skrinshotlar oldingi ishning haqiqiy holatini ko‘rsatadi.

## Nega avvalgi 63 ta unit va 46 ta e2e test bu muammolarni ushlamadi

1. **Testlar faqat funksiyani tekshirgan, o‘lcham va zichlikni emas.** Masalan, «rasm ko‘rinadi», «natija bor», «tugma ishlaydi» tekshirilgan. Lekin «preview 160px dan oshmasin» yoki «mobil bosh sahifa necha ekran» degan assert yo‘q edi.
2. **Gorizontal siljish testi faqat kenglikni tekshirgan.** 729×288 px rasm konteyner ichida qolgani uchun test o‘tib ketgan.
3. **Skrinshotlar olingan, lekin ko‘z bilan qisman ko‘rilgan.** Faqat 4 ta sahifa ko‘rib chiqilgan. Rasm yuklangan holat skrinshoti umuman olinmagan.
4. **CLS, long task va JS hajmi o‘lchanmagan.** `/tekshiruv` dagi CLS 0.297 hech bir testda ko‘rinmagan.
5. **Test ma’lumotlari kichik edi.** Fayllar 2,3 KB lik QR PNG bo‘lgan. 12 Mpx (5,9 MB) fotosurat bilan sinov yo‘q edi.
6. **«Ishlaydi» va «qulay» bir narsa deb hisoblangan.** Masalan, xabar natijasi to‘g‘ri chiqqan, lekin 3 ta uzun bir xil blok bo‘lgani UX muammosi sifatida baholanmagan.
7. **Dev rejimning sekinligi va production tezligi ajratilmagan.** Foydalanuvchi asosan `npm run dev` da ko‘rgan.

## Muammolar ro‘yxati

**Severity:** P0 — asosiy oqim, katta rasm yoki soxta da’vo; P1 — tartib, mobil, admin; P2 — bezak.

| ID | Sahifa | Sev. | Qayta hosil qilish | Haqiqiy natija | Asl sabab | Tuzatish rejasi |
|---|---|---|---|---|---|---|
| UX-001 | `/` | P1 | 1440px'da ochish | H1 3 qator; 4 ta o‘xshash matnli karta; dekor kartalar tarqoq (S01–S03) | Hero tuzilishi marketing kabi; vazifa yo‘li noaniq | Foydalanuvchi maketi asosida: 2 qatorli H1, 3 ta CTA, bitta kompozitsiyali illyustratsiya, 4 ta tezkor amal paneli |
| UX-002 | `/` 375 | P1 | Mobil, to‘liq scroll | 5941px ≈ 7,3 ekran (S04) | 10 ta to‘liq karta, takroriy CTA va ogohlantirishlar | Kompakt plitkalar (2 ustun), FAQ 3 ta, ixcham footer |
| UX-003 | header | P1 | Har qanday sahifa | 3 ta ikonkali rang tugmasi va katta CTA nav’ni siqadi (S15) | Uch rejim ikonka bilan berilgan | Bitta «UZ» menyusi (til va rang), qorong‘i header, ikonkali nav |
| UX-004 | `/holatlar` | P1 | 1440px | 10 ta bir xil vaznli matnli karta; 2 ta teng CTA (S05) | Kartada 4 blok matn | Rangli ikonka, 1 jumla, bitta asosiy CTA |
| UX-005 | `/holatlar` 375 | P1 | Mobil | 4 ta filtr ≈ 330px egallaydi (S06) | Filtrlar har doim ochiq | Qidiruv va «Filtrlar» tugmasi (yig‘iladigan panel), chiplar |
| UX-006 | `/tekshiruv` | P1 | Chek tabi | «Bank tasdig‘i emas» 2 joyda; yon panel 3 ta karta (S07) | Ogohlantirish komponenti takrorlangan | Bitta ixcham qator va «Batafsil» |
| UX-007 | `/tekshiruv` chek | P0 | Chek tabi | 3 ta karta ketma-ket, natija pastda yo‘qoladi (S09) | Bosqichsiz uzun forma | 2 bosqichli stepper; natija o‘ng ustunda |
| UX-008 | `/tekshiruv`, `/dalillar/[id]` | P0 | 5,9 MB rasm yuklash | Preview 729×288 px; dalil kartasi 336×250 px + 4 qator (S08) | `FilePreview`: `w-full max-h-72`, asl rasm decode qilinadi | 120–140px thumbnail (canvas orqali kichraytirilgan alohida blob) va lightbox |
| UX-009 | `/tekshiruv` xabar | P1 | Namuna xabar | 3 ta uzun blok, sitata takrori; 375px'da 4090px (S10) | Har bir belgi to‘liq ochiq | Ixcham insight-kartalar; tafsilot ochiladigan |
| UX-010 | `/dalillar/[id]` | P1 | Namuna ish | «NAMUNA: … — Namuna (haqiqiy emas)» va yana badge (S11) | Demo qiymatlari sarlavhaga qo‘shilgan | Sarlavhada NAMUNA yo‘q, faqat bitta badge |
| UX-011 | `/admin` | P1 | 1440/375 | Bo‘sh grafik, uzun LOCAL DEMO va namoyish matni; mobil 1865px (S12–S14) | Hamma blok doim ochiq | Kompakt bo‘sh holat, 1 qatorli banner, yig‘iladigan yordam |
| UX-012 | `/admin/*` 375 | P1 | Jadval sahifalari | Jadval `min-w-720` gorizontal scroll | Mobil uchun kartalar yo‘q | Mobilda kartalar ro‘yxati |
| FUN-001 | chek | P0 | 250 000 va 150 000 | «Summalar mos emas» chiqadi, lekin farq summasi va solishtiruv jadvali yo‘q | Natija ro‘yxat ko‘rinishida | Maydonlar jadvali, farq summasi, 3 ta aniq holat |
| FUN-002 | havola | P0 | `javascript:alert(1)` | «Havola ko‘rinishida emas» — xavf tushuntirilmaydi | Faqat `scheme://` taniladi | Xavfli sxemalar, yo‘naltirish parametrlari, localhost, HTTPS izohi |
| FUN-003 | QR | P1 | Wi-Fi yoki tel QR | Hammasi «Matn» deb chiqadi | Payload turi aniqlanmaydi | URL, telefon, Wi-Fi, e-mail, vCard va matn turlari; BarcodeDetector + jsQR |
| FUN-004 | upload | P1 | `.heic`, 16 MB fayl | Umumiy xabar | Turga xos xabar yo‘q | HEIC va hajm uchun aniq yo‘riqnoma |
| FUN-005 | `/dalillar/yangi` | P1 | `?scenario=refund-muammo` | Holat tanlanmaydi | Faqat `?holat=` o‘qiladi | Ikkalasi ham qo‘llab-quvvatlanadi |
| FUN-006 | `/murojaat` | P1 | PDF | Rasm ilovalari PDF’ga qo‘shib bo‘lmaydi; fayl nomi `murojaat-…` | Imkoniyat yo‘q | Ixtiyoriy «Ilova rasmlari bilan» (sahifaga sig‘dirilgan); `DalilBox_Murojaat_YYYY-MM-DD.pdf` |
| FUN-007 | `/murojaat` | P1 | Qoralama | Tahrir va ko‘rinish ketma-ket | 2 ustun yo‘q | Desktop’da tahrir va A4 ko‘rinish yonma-yon |
| FUN-008 | `/admin/sozlamalar` | P1 | Hammasini reset | 2-bosqichda yozib tasdiqlash yo‘q | — | «O‘CHIRISH» deb yozish talab qilinadi |
| FUN-009 | `/admin/feedback` | P2 | — | Faqat 2 ta status | — | Yangi / Ko‘rib chiqildi / Yopildi |
| FUN-010 | `/admin/audit` | P2 | 50+ yozuv | Sahifalash va CSV yo‘q | — | Sahifalash va CSV eksport |
| PERF-001 | `/tekshiruv`, `/murojaat`, `/admin` | P0 | Production yuklanish | CLS 0.297 / 0.093 / 0.079 | `useSearchParams` → Suspense skeleton → kontent almashadi | `searchParams` server prop orqali; skeleton balandligi kontentga mos |
| PERF-002 | upload, dalillar | P0 | 3 × 12 Mpx | Har bir preview to‘liq o‘lchamda decode qilinadi | Thumbnail yo‘q | Yuklashda bir marta 320px thumbnail, ro‘yxatlarda faqat thumbnail |
| PERF-003 | `/dalillar` | P1 | Ko‘p fayl | Fayllar sonini hisoblash uchun barcha yozuvlar o‘qiladi | `attachments.each` | Faqat indeks kalitlari (`orderBy("caseId").keys()`) |
| PERF-004 | dev | P1 | `npm run dev` | Sovuq sahifa 0,6–1,2 s + kompilyatsiya | Dev rejim har marshrutni birinchi ochilishda kompilyatsiya qiladi | Hujjatlashtirish; demo uchun `npm run build && npm start` |
| PERF-005 | PDF | P2 | Eksport | 117ms long task | Shriftni embed qilish | Jarayon holatini ko‘rsatish; rasmlarni kichraytirib embed qilish |
| A11Y-001 | header | P1 | — | 36px ikonka tugmalar | — | 44px nishonlar, menyuda yozuvlar |

Holati va «keyin» natijalari: [ACCEPTANCE_MATRIX.md](ACCEPTANCE_MATRIX.md) va [V6_FUNCTIONAL_MATRIX.md](V6_FUNCTIONAL_MATRIX.md).

## Holat (28.11.2026, V6 yakuni)

| ID | Holat | Dalil |
|---|---|---|
| UX-001…UX-003 | Tuzatildi | `after/home-*.png`, e2e T01, M01–M03 |
| UX-004, UX-005 | Tuzatildi | e2e V07, `after/holatlar-*.png` |
| UX-006, UX-007 | Tuzatildi | e2e V04, `after/tekshiruv-chek-upload-*.png` |
| UX-008 | Tuzatildi | e2e V01, V02 |
| UX-009 | Tuzatildi | `after/tekshiruv-xabar-natija-*.png` |
| UX-010 | Tuzatildi | e2e T08 (NAMUNA faqat badge) |
| UX-011 | Tuzatildi | e2e A01, `after/admin-*.png` |
| UX-012 | Tuzatildi (sahifa uzunroq bo'ldi — V6_PERFORMANCE_REPORT § 4) | e2e V08 |
| FUN-001…FUN-003 | Tuzatildi | e2e V04, V05; unit |
| FUN-004 | Kodda tuzatildi; e2e'da **sinalmagan** | `lib/security/sanitize.ts` |
| FUN-005 | Tuzatildi | server prop `?holat=` / `?scenario=` |
| FUN-006, FUN-007 | Tuzatildi | e2e V06 |
| FUN-008…FUN-010 | Tuzatildi | e2e A08, A09, V08 |
| PERF-001 | Tuzatildi (0,297 → 0) | e2e V03 |
| PERF-002 | Tuzatildi; V6 da yangi regressiya topildi va tuzatildi (long task 1649 → 0 ms) | V6_PERFORMANCE_REPORT |
| PERF-003 | Tuzatildi | `lib/db/hooks.ts` |
| PERF-004 | Hujjatlashtirildi. Dev qayta yuklanish sikli `.next/dev` tozalab tuzatildi | V6_PERFORMANCE_REPORT § 5 |
| PERF-005 | Qisman: progress matni bor, eng uzun long task 224 ms | — |
| A11Y-001 | Tuzatildi | e2e Q03 |
