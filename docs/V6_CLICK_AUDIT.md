# V6 — bosiladigan elementlar auditi

Har bir interaktiv element uchun: nima qilishi kerak, haqiqatda nima qiladi va qaysi test yoki qo'lda tekshiruv qamrab olgan. «Inert» (hech narsa qilmaydigan) tugma topilsa, shu yerda qayd etiladi.

Qisqartmalar: **E2E** — `tests/e2e/*`, **UI** — `scripts/gemini-ui-check*.mjs` (haqiqiy Chrome, dev).

## Umumiy (header / footer)

| Element | Kutilgan | Holat | Qamrov |
|---|---|---|---|
| Logo | `/` | OK | E2E T01 |
| Nav: Bosh sahifa, Tekshiruv, Holatlar, Murojaat, Qo‘llanma | Tegishli sahifa, faol holat | OK | E2E T01, T15 |
| «UZ» menyusi (`prefs-toggle`) | Til (faqat o‘zbekcha; ruscha o'chiq «tayyorlanmoqda») + rang rejimi | OK | E2E M01–M03 |
| «Dalillarim» (`header-cases`) | `/dalillar` | OK | E2E T01 |
| Hamburger (`menu-toggle`) | Mobil menyu, Esc, focus trap | OK | E2E T01, M03 |
| Footer havolalari | Ichki sahifalar, `/biz-haqimizda#fikr`, admin demo | OK | E2E X07 |

## Bosh sahifa `/`

| Element | Kutilgan | Holat | Qamrov |
|---|---|---|---|
| Tekshirish / Dalil yig‘ish / Murojaat tayyorlash | `/tekshiruv`, `/dalillar/yangi`, `/murojaat` | OK | E2E T01 |
| «Qanday ishlaydi» | `#qanday-ishlaydi` | OK | E2E T01 |
| 4 ta tezkor karta | `?tab=chek`, `?tab=havola`, `?tab=xabar`, `/murojaat` | OK | E2E T01 |
| Persona (Hammasi / Xaridor / Sotuvchi) | Plitkalar filtri, `?rol=` | OK | E2E T02 |
| 10 ta holat plitkasi, «Barchasini ko‘rish» | `/holatlar/[slug]`, `/holatlar` | OK | E2E T02, X07 |
| «Chekni tez tekshirish» → fayl | Fayl tekshiruvga o'tadi, 1-bosqichda ko'rinadi | OK | qo'lda (dev) |
| Namuna xabar | `/tekshiruv?tab=xabar&namuna=1` — matn to'ldirilgan | OK | qo'lda |

## Tekshiruv `/tekshiruv`

| Element | Kutilgan | Holat | Qamrov |
|---|---|---|---|
| 3 ta tab (klaviatura ← → Home End) | Panel almashadi, holat saqlanadi | OK | E2E T05–T07 |
| «Batafsil» (ogohlantirish) | Yoyiladi | OK | qo'lda |
| Chek: fayl tanlash / tashlash, O‘chirish, Ko‘rish (lightbox) | Thumbnail ≤ 160 px, lightbox ekranga sig'adi | OK | E2E V01 |
| Chek: Namuna, Keyingi, Ortga, Tahrirlash, Solishtirish, Yangi tekshiruv | 2 bosqich + natija jadvali | OK | E2E T03, T04, V04 |
| Chek: Ishga saqlash, Murojaat tayyorlash | Dialog → ish; `/murojaat` | OK | E2E T03 |
| Chek: AI bilan o‘qish (maska, rozilik, «Maydonlarga qo‘yish») | Haqiqiy Gemini → maydonlar | OK (dev) | UI 14/14 desktop |
| Havola: Tahlil qilish, Tozalash, Nusxalash (tasdiq bilan) | Havola ochilmaydi | OK | E2E T05, X01, V05 |
| QR: fayl, Namuna QR, Boshqa rasm, QR turi | Matn/Wi-Fi/telefon/URL; havola bosilmaydi | OK | E2E T06, V05 |
| Havola: AI izohi, Domenni nusxalash | Tozalangan havola | OK (dev) | UI |
| Xabar: manba, namuna, Xotiradan qo‘yish, Tozalash, Tekshirish | Natija, belgilar | OK | E2E T07 |
| Xabar: «Yana N ta belgi» | Qolganlari ochiladi | OK | qo'lda |
| Xabar: AI tahlili, Bekor qilish, Qayta urinish, AI natijasini saqlash | Bitta so'rov, natija belgilangan | OK (dev) | UI |

## Holatlar `/holatlar`, `/holatlar/[slug]`

| Element | Holat | Qamrov |
|---|---|---|
| Qidiruv, Kim uchun, Toifa, Tartib (Yangilangan ham), Tozalash | OK | E2E T02, X07 |
| Mobil «Filtrlar» paneli, «N ta holatni ko‘rsatish», toifa chiplari, filtr chipini olib tashlash | OK | E2E V07 |
| Karta (butun maydon), «Ish ochish» | OK | E2E T02 |
| Holat sahifasi: forma, Namuna, Tekshirish, Saqlash, Ish ochish, Tekshiruv markaziga | OK | E2E T08 |

## Dalillar

| Element | Holat | Qamrov |
|---|---|---|
| Ro'yxat: qidiruv, filtr, kartalar, eksport/import | OK | E2E T09–T11 |
| Usta: 4 bosqich, Qoralama, Tozalash, fayllar (thumbnail), `?holat=` / `?scenario=` | OK | E2E T09, X08 |
| Ish: Status, Murojaat/PDF, «Amallar» → Eksport, O‘chirish | OK | E2E T10, Q01 |
| Ish: tablar, voqealar CRUD, dalil grid (Ko‘rish, Tavsif, Yuklab olish, O‘chirish), checklist, qaydlar | OK | E2E T10, V02, X03 |

## Murojaat `/murojaat`

| Element | Holat | Qamrov |
|---|---|---|
| Ish tanlash (URL `?case=` saqlanadi), Yangi ish | OK | E2E T12, T12b |
| Orqaga / Keyingi, Qoralamani yaratish, Saqlash | OK | E2E T12–T13 |
| A4 ko‘rinish (desktop'da yonma-yon) | OK | E2E V06 |
| AI qoralama (o'rinbosarlar, rozilik, «Muharrirga qo‘yish», to'ldirilmagan joylar ogohlantirishi) | OK (dev) | UI 12/12 |
| Ilova rasmlari bilan, Tasdiqlayman, PDF (`DalilBox_Murojaat_*.pdf`), Chop etish | OK | E2E T12–T13, V06, X02 |

## Admin (11 bo'lim)

| Bo'lim | Holat | Qamrov |
|---|---|---|
| Panel: KPI, bo'sh grafik, tizim holati, tezkor amallar, namoyish rejasi (yig'iladi) | OK | E2E A01 |
| Holatlar, Qoidalar, Shablonlar, Qo‘llanmalar, Manbalar (CRUD, nusxa, arxiv; mobil kartalar) | OK | E2E A03–A07, X04, V08 |
| Test laboratoriyasi (+ jonli Gemini bo'limi) | OK | E2E X10; jonli — qo'lda |
| Fikrlar: 3 status, Yopish, javob qoralamasi, eksport, o'chirish | OK | E2E A08, X05 |
| Integratsiyalar: guruhlar, PDF/QR sinovi, Gemini kartasi va «Ulanishni sinash» | OK | E2E A11; UI (haqiqiy sinov 691 ms) |
| Sozlamalar: ko'rinish, zaxira, NAMUNA, tiklash, «O‘CHIRISH» bilan reset | OK | E2E A09, X06 |
| Audit: qidiruv, filtrlar, sahifalash, JSON/CSV, tozalash | OK | E2E A10, V08 |

**Inert tugma topilmadi.** Yuqoridagi barcha tugmalar test yoki qo'lda tekshiruvda haqiqiy natija berdi.
