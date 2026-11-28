# DalilBox — yakuniy hisobot

**Sana:** 2026-11-28
**Asos:** `docs/DalilBox_MASTER_PROMPT_V3_ULTRA_PRO_UZ.txt` (V3.0)

Bu hujjatdagi barcha natijalar shu sanada haqiqatan bajarilgan buyruqlarga asoslangan. Qilinmagan ishlar ham shu yerda ochiq ko‘rsatilgan.

## 1. Tayyor funksiyalar

**Haqiqiy ishlaydigan funksiyalar:**

| Funksiya | Tafsilot |
|---|---|
| Tekshiruv markazi | Chek solishtiruvi (MATCH, MISMATCH, UNKNOWN), havola va QR tahlili (havola ochilmaydi), xabar tahlili (18 ta izohli qoida, lotin va kirill) |
| 10 ta holat | Har biri uchun forma yoki tekshiruv, voqealar ketma-ketligi, dalillar ro‘yxati, ishga saqlash |
| Ishlar | 4 bosqichli usta (avtosaqlash bilan), dalil fayllari, voqealar, tekshiruv qaydlari, checklist, status tarixi, eksport/import, o‘chirish |
| Murojaat | Xavfsiz shablonlar → tahrirlanadigan qoralama → foydalanuvchi tasdig‘i → A4 PDF (ko‘p sahifali, o‘zbek lotin va kirill, sahifa raqami) yoki chop etish |
| Rang rejimlari | Avtomatik (qurilmaga ergashadi), Yorug‘, Qorong‘i. Ochiq sayt va admin uchun umumiy, oq «chaqnash» yo‘q, chop etishda doim yorug‘ (M01–M05) |
| Kontent sahifalari | Qo‘llanma va FAQ, manbalar reestri, maxfiylik (ma’lumotni o‘chirish bilan), «Biz haqimizda» (lokal fikr formasi bilan), 404 |
| Admin LOCAL DEMO (11 bo‘lim) | Katalog, qoidalar, shablonlar, qo‘llanmalar va manbalar CRUD. O‘zgarishlar shu brauzerdagi ochiq saytda darhol ko‘rinadi. Yana: test laboratoriyasi, fikrlar, integratsiyalar holati, sozlamalar, audit |

**Demo / namuna sifatida belgilanganlar:**

- «NAMUNA» ma’lumotlar: chek, xabarlar, QR, ishlar, fikrlar, test laboratoriyasi namunalari.
- Admin panel faqat lokal demo: login yo‘q, global ma’lumot yo‘q.

## 2. Repozitoriy, stack va versiyalar

```
app/(public)/…          12 ta ochiq marshrut
app/admin/…             11 ta admin marshrut
components/{ui,layout,admin,cases,scenarios,common}
features/{checks,scenarios,cases,complaints,content,home,admin-catalog,settings}
lib/{db,rules,receipt,export,qr,security}, data/, types/
tests/unit (3 fayl, 63 test), tests/e2e (6 spec, 46 test)
docs/ (15 hujjat + evidence/), public/{fonts,demo}, scripts/
```

Taxminan 11 300 qator TypeScript/TSX.

**Versiyalar:**

| Toifa | Paketlar |
|---|---|
| Asos | Next.js 16.4.6, React 19.3.1, TypeScript 6.0.3 |
| Dizayn | Tailwind CSS 4.3.5, lucide-react 1.83.0 |
| Ma’lumot | Dexie 4.4.7, dexie-react-hooks 4.4.0, Zod 4.6.7 |
| Fayl | pdf-lib 1.17.1, @pdf-lib/fontkit 1.1.1, jsQR 1.4.0 |
| Test va sifat | Vitest 5.1.2, Playwright 1.65.1, ESLint 9.39.5 (eslint-config-next 16.4.6), pdfjs-dist 6.5.438 (faqat testlarda) |

## 3. Ochiq marshrutlar

Barcha ochiq marshrutlar ishlaydi va e2e test bilan tasdiqlangan (**PASS**):

| Marshrut | Testlar |
|---|---|
| `/` | T01, T02, X07 |
| `/tekshiruv` (3 bo‘lim) | T03–T07, X01, X08 |
| `/holatlar` | T02, X07 |
| `/holatlar/[slug]` (10 ta) | T02, T08 |
| `/dalillar` | T11, X03, X09 |
| `/dalillar/yangi` | T09, X08 |
| `/dalillar/[id]` | T09, T10, X03 |
| `/murojaat` | T12–T13, T12b, X02 |
| `/qollanma`, `/manbalar`, `/maxfiylik`, `/biz-haqimizda` | T14, A08, X09 |
| 404 | T14 |

Har bir tugma va testi: [docs/ACCEPTANCE_MATRIX.md](docs/ACCEPTANCE_MATRIX.md).

## 4. Admin marshrutlari (LOCAL DEMO)

Barcha 11 ta admin bo‘limi **PASS**:

- `/admin` — KPI'lar haqiqiy lokal ma’lumotdan olinadi;
- holatlar, qoidalar, test laboratoriyasi, shablonlar, qo‘llanmalar, manbalar — to‘liq CRUD; o‘zgarish shu brauzerdagi ochiq saytda ko‘rinadi;
- fikrlar — faqat lokal;
- integratsiyalar — haqiqiy holat ko‘rsatiladi;
- sozlamalar, audit.

Testlar: A01–A13, X04–X06, X10.

## 5. 10 ta holat

Barchasida to‘g‘ri kiritish ish sifatida saqlanadi, noto‘g‘ri kiritish rad etiladi (T08). Har bir holat bo‘yicha jadval: [docs/SCENARIO_MATRIX.md](docs/SCENARIO_MATRIX.md).

## 6. Tekshiruv turlarining haqiqiy holati

| Qism | Holat | Cheklov |
|---|---|---|
| Chek | Qo‘lda kiritilgan ma’lumotlar solishtiriladi | **Bank tasdig‘i emas.** Chek haqiqiyligi aniqlanmaydi |
| OCR | **ULANMAGAN** | Ma’lumot qo‘lda kiritiladi |
| QR | Brauzerda o‘qiladi | Havola avtomatik ochilmaydi |
| Havola | Faqat yozilishi tahlil qilinadi | Sayt obro‘si tekshirilmaydi, tarmoqqa so‘rov yuborilmaydi |
| Xabar | Izohli qoidalar | Foiz yo‘q. «Belgi yo‘q» degani «xavfsiz» emas |
| PDF | Ishlaydi | Unit va e2e testlarda PDF qayta o‘qib tekshirilgan |

## 7. Ma’lumotlar va maxfiylik

- Barcha ma’lumot IndexedDB'da (`dalilbox`, sxema v1). Usta avtosaqlashi uchun vaqtincha localStorage ishlatiladi.
- Zaxira: JSON fayl. Fayllar base64 ko‘rinishida saqlanadi, Zod bilan tekshiriladi, versiya nazorat qilinadi, ustidan yozishdan oldin rozilik so‘raladi.
- Ma’lumotni o‘chirish uch joyda bor: `/dalillar`, `/maxfiylik`, `/admin/sozlamalar`.
- Ma’lumot serverga yuborilmaydi: T05 va T06 da tashqi so‘rovlar 0 ta. Audit ish matnini yozmaydi (A10).
- Batafsil: [docs/SECURITY_AND_PRIVACY.md](docs/SECURITY_AND_PRIVACY.md).

## 8. Testlar

| Buyruq | Natija |
|---|---|
| `npm run lint` | PASS (0 xato, 0 ogohlantirish) |
| `npm run typecheck` | PASS |
| `npm test` | **63 / 63 PASS** |
| `npm run build` | PASS (24 ta sahifa yaratildi) |
| `npx playwright test` (Chrome) | **46 / 46 PASS** (6,6 daqiqa) |

Dalillar: `docs/evidence/{checks,unit-tests,e2e-results}.txt`.

**E2E testlar topgan va tuzatilgan 8 ta xato:**

1. Ikki bosqichli tasdiq oynasida ikkinchi bosqich chiqmasdi.
2. 320px kenglikda sahifa 16px kengayib ketardi.
3. Mobil header'dagi tugma yashirilmasdi.
4. Favicon so‘rovi 404 qaytarardi.
5. Arxivlangan holat bir lahza ko‘rinardi.
6. Ish kartasidagi menyu amal bajarilgandan keyin ochiq qolardi.
7. Yorug‘ rejimda sariq ogohlantirish matni kontrasti 3.64:1 edi (talab 4.5:1) — 4.89:1 ga ko‘tarildi.
8. Mavzu tanlagichi kichik ekranda yashirilmasdi.

## 9. Responsive

- **Gorizontal siljish testi:** 320, 360, 375, 390, 430, 768, 1024, 1280, 1440 px × 20 ta marshrut — siljish yo‘q (PASS).
- **Skrinshotlar** (haqiqiy fayllar): `docs/evidence/screenshots/` — 375px va 1440px.
  - 320, 390 va 768px uchun skrinshot olinmagan, faqat avtomatik tekshirilgan.

## 10. Xavfsizlik, accessibility va tezlik

| Tekshiruv | Natija |
|---|---|
| Maxfiy kalitlar (repo va brauzer bundle) | Topilmadi — `docs/evidence/secret-scan.txt` |
| XSS | Bajarilmadi (T07) |
| Fayl turi tekshiruvi | Ishlaydi |
| Xavfli regex | Rad etiladi |
| Skip-link, fokus, tugma o‘lchami | Ishlaydi (Q03) |
| Lighthouse (performance, a11y, SEO) | **NOT MEASURED** |
| Safari/iOS, Firefox, ekran o‘qituvchi | **NOT RUN** |
| Content-Security-Policy | Qo‘yilmagan (cheklov sifatida hujjatlangan) |

## 11. Git

- Branch: `main`. Lokal commitlar (6 ta), eng oxirgisi bu hisobot commit'i — `git log --oneline` bilan ko‘ring.
- **Push qilinmagan:** origin'dan oldinda. Foydalanuvchi GitHub'ga yuborishni alohida ruxsatsiz taqiqlagan edi.
- GitHub repozitoriy hozir **private**.

## 12. Deploy

**Deploy qilinmagan.** Vercel URL yo‘q. Qadamlar: [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md). Vercel login va ruxsat kerak.

## 13. Ishlamaydigan yoki qilinmagan narsalar

| Nima | Sabab | Qanday tugatiladi |
|---|---|---|
| OCR | Bundle hajmi va vaqt | Brauzerda ishlaydigan OCR (lazy load) + har doim qo‘lda tuzatish imkoniyati |
| Bank va to‘lov integratsiyasi | Shartnoma va ruxsat yo‘q | [INTEGRATION_MATRIX.md](docs/INTEGRATION_MATRIX.md) dagi 9 ta shart |
| Login va bulutli sinxronlash | Server yo‘q | Auth + RLS bilan keyingi bosqich |
| Rus tili | P0 ga kirmagan | i18n qatlami |
| CSP sarlavhasi | Next.js nonce sozlamasi kerak | `middleware` orqali nonce |
| Lighthouse va brauzerlararo sinov | Vosita ishga tushirilmagan | Deploydan keyin o‘lchash |
| Manbalar «ko‘rib chiqilgan» emas | Jamoa ularni hali o‘qimagan | `/admin/manbalar` da sana bilan belgilash |

## 14. Qo‘lda tayyorlanishi shart bo‘lgan materiallar

1. Kanvas PDF.
2. 3 ta haqiqiy intervyu jurnali.
3. MVP pasportini haqiqiy URL bilan to‘ldirish.
4. Video.
5. Universitet tasdig‘i PDF.
6. Public GitHub havolasi.
7. Google Form.
8. `/biz-haqimizda` dagi jamoa ma’lumotlari.

Ro‘yxat: [docs/HACKATHON_SUBMISSION_CHECKLIST.md](docs/HACKATHON_SUBMISSION_CHECKLIST.md).

## 15. Video uchun uchta sinalgan demo oqimi

1. **Sotuvchi:** chek → «tekshirmadim» → ogohlantirish → ishga saqlash. Testlar: T03, T04, T08.
2. **Xaridor:** «Mahsulot kelmadi» → voqealar → ish → murojaat → PDF. Testlar: T08, T12–T13.
3. **QR yoki xabar:** belgilar ko‘rinadi → adminda qoida o‘chiriladi → natija o‘zgaradi. Testlar: T06, A04.

Ssenariy: [docs/VIDEO_DEMO_SCRIPT.md](docs/VIDEO_DEMO_SCRIPT.md).

## 16. AI coding assistant

- **Vosita:** Claude Code (Anthropic).
- **Nima qildi:**
  - texnik topshiriq asosida arxitektura tuzdi;
  - barcha kod, testlar va hujjatlarni yozdi;
  - testlarni ishga tushirdi va topilgan xatolarni tuzatdi.
- **Jamoaga qolgan ishlar:** kodni ko‘rib chiqish, haqiqiy intervyular, statistikani asl manbadan tekshirish, ruxsat berish (push va deploy).
- Har bir commit'da «Co-Authored-By: Claude» qatori bor.

## 17. Hakamga topshirishdan oldingi 15 bandlik tekshiruv

1. [ ] Trek va rasmiy vazifa tashkilotchidan yozma tasdiqlangan.
2. [ ] Muddatdagi ziddiyat (00:00 yoki 23:59) aniqlangan.
3. [ ] Jamoa soni va tarkibi ro‘yxatdagiga mos.
4. [ ] `git push` qilingan, repozitoriy public yoki tashkilotchi collaborator.
5. [ ] Vercel'ga deploy qilingan, URL inkognitoda ochiladi.
6. [ ] Deploydan keyin `/admin/integratsiyalar` → PDF va QR sinovi «ISHLAYAPTI».
7. [ ] Telefonda bosh sahifa, tekshiruv va murojaat ko‘rib chiqilgan.
8. [ ] 3 ta haqiqiy intervyu, rozilik va kontakt bilan.
9. [ ] Kanvasdagi har bir raqam asl manbadan tekshirilgan.
10. [ ] `/manbalar` da tekshirilgan manbalar «ko‘rib chiqilgan» deb belgilangan.
11. [ ] MVP pasporti: URL, AI, kutubxonalar, cheklovlar.
12. [ ] `/biz-haqimizda`: jamoa, OTM, aloqa kanali to‘ldirilgan.
13. [ ] Video 2:45–3:15, kadrda haqiqiy a’zolar, faqat NAMUNA ma’lumot.
14. [ ] Universitet tasdig‘i PDF.
15. [ ] Google Form sardor tomonidan bir marta, muddatdan oldin yuborilgan.
