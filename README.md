# DalilBox

**Onlayn xaridda shubhali belgilarni tushuning, dalillarni yo‘qotmang va murojaatingizni tartibli tayyorlang.**

DalilBox — Zakovat Hackaton 2026 uchun yaratilgan MVP. U onlayn xarid va sotuvda muammo chiqqanda foydalanuvchiga yordam beradi:

- **tushunish:** chek, havola, QR va xabardagi shubhali belgilarni izoh bilan ko‘rsatadi;
- **dalil yig‘ish:** voqealar, fayllar va sanalarni bitta ishga to‘playdi;
- **murojaat tayyorlash:** qoralamani tuzadi va PDF qilib beradi.

> **Muhim cheklovlar.** DalilBox bank bilan ulanmagan va to‘lovni tasdiqlamaydi. Kimningdir firibgar ekanini aniqlamaydi. Huquqiy maslahat bermaydi va murojaatni hech qayerga yubormaydi. Ishlar va dalillar faqat foydalanuvchining brauzerida (IndexedDB) saqlanadi. Ixtiyoriy Gemini AI tahlili **faqat foydalanuvchi roziligi bilan** va maskalangan ma’lumot bilan ishlaydi (pastga qarang).

## Holat

| | |
|---|---|
| Trek | 2-trek «Raqamli davlat, huquq va adolat» — **shartli nomzod**. Ro‘yxatdan o‘tgan trek va uning rasmiy vazifasiga moslik hali tasdiqlanmagan. |
| Muddat | 2026-11-30, 23:59 (Toshkent). ⚠️ Shaklning «Materiallar» sahifasida 30-noyabr 00:00 dan keyin tahrirlamaslik haqida yozuv bor — tashkilotchidan **yozma aniqlik** olish kerak. |
| Jamoa | Eski nizomda 3 talaba, yangi qoidalarda 3–5 talaba deyilgan. Bu farqni tashkilotchi bilan aniqlashtirish kerak. |
| Deploy | Hali internetga joylanmagan (Vercel'ga joylash uchun alohida ruxsat kerak). |

## Ishga tushirish

Kerak bo‘ladi: Node.js 20+ (Node 24.19 da sinalgan) va npm.

```bash
npm install
npm run dev -- -p 3001   # http://localhost:3001
```

Production rejimi:

```bash
npm run build
npm start
```

## Tekshiruvlar

```bash
npm run lint         # ESLint
npm run typecheck    # TypeScript (strict)
npm test             # Vitest unit testlar (113 ta, shu jumladan 24 ta AI mock)
npm run build        # production build
npm run test:e2e     # Playwright, o‘rnatilgan Google Chrome bilan (57 ta)
```

`test:e2e` testlari `next start` ni 3210-portda o‘zi ishga tushiradi. Undan oldin `npm run build` bajarilgan bo‘lishi kerak. Testlar kompyuterda o‘rnatilgan Chrome'dan foydalanadi (`channel: "chrome"`).

Oxirgi haqiqiy natijalar [docs/evidence/](docs/evidence/) papkasida, to‘liq holat jadvali esa [docs/ACCEPTANCE_MATRIX.md](docs/ACCEPTANCE_MATRIX.md) da.

## Gemini AI (ixtiyoriy)

1. Loyiha ildizidagi `.env.local` ga kalitni yozing (bu fayl git'ga **kirmaydi**):
   ```
   GEMINI_API_KEY=SHU_YERGA_KALIT
   GEMINI_MODEL=gemini-3.5-flash-lite
   ```
2. Dev serverni qayta ishga tushiring.
3. `/admin/integratsiyalar` → «Ulanishni sinash».

Qanday ishlaydi:
- Kalit **faqat serverda** o‘qiladi. Brauzer va client bundle'da kalit yo'q; bu tekshirilgan.
- Har bir AI so'rovi uchun rozilik katagi va tugma bosish kerak. Foydalanuvchi oldindan nima yuborilishini ko'radi:
  - chekdagi maxfiy joylar qora bilan yopiladi va yangi JPEG chiziladi;
  - matnda karta, telefon va e-mail `[KARTA]` kabi belgilarga almashtiriladi;
  - qoralamada ism, aloqa va hudud o'rinbosarlar bilan yuboriladi.
- AI natijasi doim «Gemini AI taxmini» deb belgilanadi. Bu bank yoki davlat tasdig'i emas.
- **Production'da AI sukut bo'yicha yopiq.** Autentifikatsiya va bardoshli kvota bo'lmaguncha shunday qoladi.

Batafsil: [docs/GEMINI_INTEGRATION_PLAN.md](docs/GEMINI_INTEGRATION_PLAN.md), [docs/GEMINI_PRIVACY.md](docs/GEMINI_PRIVACY.md), [docs/GEMINI_OPERATIONS.md](docs/GEMINI_OPERATIONS.md), [docs/GEMINI_TEST_MATRIX.md](docs/GEMINI_TEST_MATRIX.md).

## Marshrutlar

**Ochiq sahifalar:**

| Marshrut | Vazifasi |
|---|---|
| `/` | Bosh sahifa |
| `/tekshiruv` | Tekshiruv markazi: chek, havola/QR, xabar |
| `/holatlar`, `/holatlar/[slug]` | 10 ta holat katalogi va har birining sahifasi |
| `/dalillar` | Ishlar ro‘yxati |
| `/dalillar/yangi` | Yangi ish ustasi |
| `/dalillar/[id]` | Bitta ishning sahifasi |
| `/murojaat` | Murojaat qoralamasi va PDF |
| `/qollanma` | Qo‘llanma va FAQ |
| `/manbalar` | Manbalar ro‘yxati |
| `/maxfiylik` | Maxfiylik |
| `/biz-haqimizda` | Loyiha haqida va fikr formasi |
| har qanday noto‘g‘ri manzil | 404 sahifasi |

**Admin (faqat LOCAL DEMO):** `/admin`, `/admin/holatlar`, `/admin/qoidalar`, `/admin/test-lab`, `/admin/shablonlar`, `/admin/qollanmalar`, `/admin/manbalar`, `/admin/feedback`, `/admin/integratsiyalar`, `/admin/sozlamalar`, `/admin/audit`.

Admin panelida login yo‘q. U **faqat shu brauzerdagi** katalog va qoidalarni o‘zgartiradi. Boshqa foydalanuvchilarning ma’lumotini ko‘rmaydi va haqiqiy global admin emas.

## Texnologiyalar

| Soha | Vosita |
|---|---|
| Asos | Next.js 16 (App Router), React 19, TypeScript (strict) |
| Dizayn | Tailwind CSS 4, Lucide ikonalari |
| Ma’lumot | IndexedDB (Dexie 4), Zod 4 (zaxira fayllarni tekshirish) |
| Fayl | pdf-lib + DejaVu Sans (PDF), jsQR (QR o‘qish) |
| Test | Vitest, Playwright |

Batafsil: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Hujjatlar

| Fayl | Mazmuni |
|---|---|
| [FINAL_REPORT.md](FINAL_REPORT.md) | Yakuniy hisobot |
| [docs/ACCEPTANCE_MATRIX.md](docs/ACCEPTANCE_MATRIX.md) | Har bir funksiyaning test holati |
| [docs/V6_FUNCTIONAL_MATRIX.md](docs/V6_FUNCTIONAL_MATRIX.md), [docs/V6_PERFORMANCE_REPORT.md](docs/V6_PERFORMANCE_REPORT.md) | V6: T001–T040 va tezlik hisoboti |
| [docs/REPAIR_AUDIT.md](docs/REPAIR_AUDIT.md), [docs/SCREENSHOT_AUDIT_V6.md](docs/SCREENSHOT_AUDIT_V6.md), [docs/CHANGELOG_REPAIR.md](docs/CHANGELOG_REPAIR.md) | Topilgan muammolar, skrinshot auditi, o‘zgarishlar |
| [docs/GLOBAL_BENCHMARK.md](docs/GLOBAL_BENCHMARK.md) | Dunyo servislari tahlili (nusxa emas) |
| `docs/GEMINI_*.md` | Gemini integratsiyasi: reja, maxfiylik, ishlatish, testlar |
| [docs/HACKATHON_SUBMISSION_CHECKLIST.md](docs/HACKATHON_SUBMISSION_CHECKLIST.md) | Topshirish ro‘yxati |
| [docs/MVP_PASSPORT_DRAFT.md](docs/MVP_PASSPORT_DRAFT.md), [docs/CANVAS_DRAFT.md](docs/CANVAS_DRAFT.md) | MVP pasporti va kanvas qoralamalari |
| [docs/INTERVIEW_QUESTIONS.md](docs/INTERVIEW_QUESTIONS.md), [docs/VIDEO_DEMO_SCRIPT.md](docs/VIDEO_DEMO_SCRIPT.md) | Intervyu savollari va video ssenariysi |
| [docs/SECURITY_AND_PRIVACY.md](docs/SECURITY_AND_PRIVACY.md), [docs/INTEGRATION_MATRIX.md](docs/INTEGRATION_MATRIX.md) | Xavfsizlik va integratsiyalar holati |
| [docs/DalilBox_MASTER_PROMPT_V3_ULTRA_PRO_UZ.txt](docs/DalilBox_MASTER_PROMPT_V3_ULTRA_PRO_UZ.txt) | Texnik topshiriq (asl fayl) |

## AI dan foydalanish

Kod, testlar va hujjatlar **Claude Code** (Anthropic) AI yordamchisi bilan yozilgan. Git tarixida u «Co-Authored-By» qatori bilan ko‘rinadi.

Sayt ichida esa ixtiyoriy **Google Gemini** tahlili bor. U foydalanuvchi roziligisiz hech narsa yubormaydi; lokal tekshiruvlar AI'siz to‘liq ishlaydi.

## Xavfsizlik

Parol, API kalit va boshqa maxfiy ma’lumotlar repozitoriyga yozilmaydi.
- `GEMINI_API_KEY` faqat `.env.local` da turadi; `.env.*` fayllari `.gitignore` orqali chiqarilgan. Namuna: `.env.example`.
- `NEXT_PUBLIC_` prefiksi kalit uchun ishlatilmaydi.
- AI endpointlarida himoya: same-origin tekshiruvi, rate limit, tana o'lchami limiti va Zod validatsiyasi.

Batafsil: [docs/V6_SECURITY_PRIVACY_REVIEW.md](docs/V6_SECURITY_PRIVACY_REVIEW.md).
