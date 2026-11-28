# MVP pasporti — QORALAMA

> Rasmiy forma shabloni bilan solishtirib to‘ldiring. `[ ... ]` qavsdagi joylarni jamoa o‘zi to‘ldiradi. Bu yerdagi funksiyalar ro‘yxati kodda haqiqatan mavjud va sinalgan narsalarga mos.

## 1. Umumiy ma’lumot

| | |
|---|---|
| Mahsulot nomi | DalilBox |
| MVP turi | Ishlaydigan prototip (veb-ilova) |
| Havola | `[Vercel URL — deploy qilingach]` |
| Ish tarixi | `[GitHub havolasi — public qilinganidan keyin]` |
| Trek | `[ro‘yxatdan o‘tgan trek va rasmiy vazifa]` |
| Jamoa | `[a’zolar, OTM]` |

## 2. Mahsulot qanday ishlaydi (asosiy ssenariy)

1. Foydalanuvchi holatni tanlaydi (10 tadan biri) yoki tekshiruv markazini ochadi.
2. Ma’lumot kiritadi. Tekshiruv markazida uchta yo‘l bor:
   - chek ma’lumotini va bank ilovasida o‘zi ko‘rgan kirimni solishtiradi;
   - havola yoki QR ichidagi manzilni ochmasdan tahlil qiladi;
   - xabardagi shubhali belgilarni ko‘radi.
3. Natijani ishga saqlaydi, dalil fayllarini qo‘shadi va voqealarni sanasi bilan yozadi.
4. Murojaat qoralamasini yaratadi, tahrirlaydi, tasdiqlaydi va PDF qilib yuklab oladi.

## 3. Imkoniyatlar (haqiqatan ishlaydi)

| Imkoniyat | Tafsilot |
|---|---|
| Tekshiruv markazi | Chek solishtiruvi, havola va QR tahlili, xabar tahlili. Bularning barchasi izohli qoidalar bilan ishlaydi |
| 10 ta holat | Har biri uchun forma, voqealar ketma-ketligi va kerakli dalillar ro‘yxati |
| Ishlar | Yaratish (4 bosqichli usta), tahrirlash, dalil fayllari, voqealar, checklist, status |
| Zaxira | Eksport va import (JSON) |
| Murojaat | Xavfsiz shablon, A4 PDF (o‘zbek lotin va kirill), chop etish |
| Admin demo (lokal) | Holatlar, qoidalar, shablonlar, qo‘llanmalar va manbalarni tahrirlash. Qoidalar test laboratoriyasi, audit |

## 4. Nima QILMAYDI (cheklovlar)

- Bank bilan ulanmagan. To‘lovni tasdiqlamaydi va chek haqiqiyligini aniqlamaydi.
- Firibgarlik ehtimolini foizda bermaydi. Faqat topilgan belgilarni izohlaydi.
- Murojaatni yubormaydi. Huquqiy maslahat bermaydi.
- Login va bulut yo‘q. Ma’lumot faqat shu qurilmadagi brauzerda saqlanadi.
- OCR yo‘q. Chek ma’lumoti qo‘lda kiritiladi.
- Admin panel himoyalanmagan. U faqat o‘z brauzerdagi demo katalogni o‘zgartiradi.

## 5. Texnologiyalar va kutubxonalar

| Kutubxona | Versiya | Litsenziya | Nima uchun |
|---|---|---|---|
| Next.js | 16.4.6 | MIT | Freymvork |
| React | 19.3.1 | MIT | UI |
| TypeScript | 6.0.3 | Apache-2.0 | Turlar |
| Tailwind CSS | 4.3.5 | MIT | Dizayn |
| Dexie / dexie-react-hooks | 4.4.7 / 4.4.0 | Apache-2.0 | IndexedDB |
| Zod | 4.6.7 | MIT | Zaxira faylni tekshirish |
| pdf-lib + @pdf-lib/fontkit | 1.17.1 / 1.1.1 | MIT | PDF |
| jsQR | 1.4.0 | Apache-2.0 | QR o‘qish |
| lucide-react | 1.83.0 | ISC | Ikonalar |
| DejaVu Sans shrifti | 2.37 | Bitstream Vera / Public Domain (`public/fonts/LICENSE-DejaVu.txt`) | PDF dagi o‘zbekcha harflar |
| Inter shrifti | — | SIL OFL 1.1 | Interfeys (next/font orqali o‘z domenimizdan beriladi) |
| Vitest, Playwright, ESLint | 5.1.2 / 1.65.1 / 9.39.5 | MIT / Apache-2.0 / MIT | Testlar |

## 6. AI vositalari (ochiq ko‘rsatiladi)

| Vosita | Qayerda | Qanday |
|---|---|---|
| Claude Code (Anthropic, Claude modeli) | Kod, testlar, hujjatlar, UI matnlari | Jamoa topshiriq berdi (texnik topshiriq: `docs/DalilBox_MASTER_PROMPT_V3_ULTRA_PRO_UZ.txt`). AI kodni yozdi va testlarni ishga tushirdi. Commitlarda «Co-Authored-By: Claude» qatori bor |
| `[boshqa AI vositalar, agar ishlatilgan bo‘lsa]` | | |

Saytning o‘zi AI'dan foydalanmaydi. Foydalanuvchi matni hech qanday AI xizmatiga yuborilmaydi.

Intervyular AI bilan **yaratilmagan**. `[jamoa tasdiqlaydi]`

## 7. Tashqi materiallar

- **Ikonalar:** Lucide (ISC).
- **Logo va illyustratsiya:** loyiha uchun chizilgan original SVG/CSS.
- **Shriftlar:** yuqoridagi jadvalga qarang.
- **Statistika:** `/manbalar` sahifasidagi havolalar. Hozir ularning holati «Tekshirilsin». Kanvasga yozishdan oldin asl manbadan tekshiriladi.
- **Bank va to‘lov tizimlarining logotiplari ishlatilmagan.**

## 8. Sinov holati

- 63 ta unit va 46 ta brauzer (Chrome) testi o‘tdi.
- Lint, typecheck va build xatosiz.
- Tafsilot: `docs/ACCEPTANCE_MATRIX.md`.
- O‘lchanmagan: Lighthouse, Safari/iOS.
