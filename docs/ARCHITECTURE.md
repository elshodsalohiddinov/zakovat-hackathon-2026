# Arxitektura

## Umumiy tamoyil: local-first

DalilBox to‘liq brauzerda ishlaydi:

- Server faqat statik sahifalar va JavaScript'ni beradi.
- Foydalanuvchi kiritgan matn, fayl va ishlar **serverga hech qachon yuborilmaydi**.
- API marshrutlar, ma’lumotlar bazasi serveri va login yo‘q.

```
Brauzer
 ├─ Next.js sahifalari (React 19, client komponentlar)
 ├─ Qoidalar dvigateli (lib/rules)      ← sof funksiyalar, tarmoqsiz
 ├─ Chek solishtiruvi (lib/receipt)     ← sof funksiya
 ├─ QR o‘quvchi (lib/qr, jsQR)          ← canvas orqali, tarmoqsiz
 ├─ PDF generatori (lib/export, pdf-lib)← shrift shu saytdan (/fonts)
 └─ IndexedDB «dalilbox» (Dexie)        ← ishlar, fayllar, katalog, audit
```

## Papkalar

| Papka | Mazmuni |
|---|---|
| `app/(public)/` | Ochiq sahifalar (umumiy header va footer bilan) |
| `app/admin/` | Admin demo sahifalari (alohida qobiq) |
| `components/ui/` | Tugma, karta, forma, dialog, toast, tab, stepper |
| `components/layout/` | Logo, ochiq sahifalar qobig‘i |
| `components/admin/` | Admin qobig‘i, umumiy CRUD komponenti |
| `components/cases/`, `components/scenarios/`, `components/common/` | Ish, holat kartasi, fayl ko‘rinishi |
| `features/checks/` | Tekshiruv markazi: chek, havola/QR, xabar, natija, saqlash |
| `features/scenarios/` | Katalog, holat sahifasi, holat formasi |
| `features/cases/` | Ishlar ro‘yxati, usta, ish sahifasi va uning bo‘limlari |
| `features/complaints/` | Murojaat qoralamasi |
| `features/content/` | Qo‘llanma, manbalar, maxfiylik, fikr formasi |
| `features/admin-catalog/` | Admin bo‘limlari |
| `lib/db/` | Dexie sxemasi, repozitoriy, hook'lar, zaxira (Zod) |
| `lib/rules/` | Matn va havola dvigateli, holat formasi tahlili, laboratoriya |
| `lib/receipt/` | Chek va bank ma’lumotini solishtirish |
| `lib/export/` | PDF va xavfsiz shablon |
| `lib/security/` | Matnni tozalash, faylni tekshirish, xavfsiz regex |
| `data/` | Boshlang‘ich 10 ta holat, 18 ta qoida, qo‘llanma, manba, shablon va DEMO testlar |
| `types/domain.ts` | Barcha domen turlari |
| `tests/unit`, `tests/e2e` | Vitest va Playwright testlari |

## Ma’lumotlar modeli (IndexedDB, sxema v1)

| Jadval | Kalit | Izoh |
|---|---|---|
| `scenarios` | id | 10 ta boshlang‘ich holat. Admin tahrirlaydi va arxivlaydi |
| `rules` | id | Izohli xavf qoidalari (keyword, contains, xavfsiz regex) |
| `cases` | id | Ish: faktlar, voqealar, checklist, tekshiruv qaydlari, status tarixi |
| `attachments` | id, caseId | Dalil fayli (Blob) va uning tavsifi |
| `drafts` | id, caseId | Murojaat qoralamasi (har bir ish uchun bitta) |
| `templates`, `guides`, `faqs`, `sources` | id | Admin tahrirlaydigan kontent |
| `feedback` | id | Faqat lokal fikrlar |
| `audit` | id | Lokal tarix. Ish matni va fayl mazmuni **yozilmaydi** |
| `settings` | key | Ko‘rinish sozlamalari |
| `labTests` | id | Test laboratoriyasi uchun sintetik namunalar |

Baza birinchi ochilganda boshlang‘ich katalog bilan to‘ldiriladi (Dexie `populate`). Ish o‘chirilganda unga tegishli fayllar va qoralama ham bitta tranzaksiyada o‘chiriladi.

## Dvigatel shartnomasi

- **`analyzeText(text, rules, {scenarioId})`** → `AnalysisResult { state: findings | no-findings | insufficient, findings[], limitations[], engineVersion }`.
  - Lotin va kirill matnini normallashtiradi.
  - Noto‘g‘ri regex qoidani yiqitmasdan o‘tkazib yuboradi.
  - Ehtimol foizini **hech qachon** qaytarmaydi.
- **`analyzeUrl` / `analyzeQrContent`** — havolani faqat matn sifatida tahlil qiladi. `fetch` yo‘q.
- **`compareReceipt(receipt, bank)`** → `MATCH | MISMATCH | UNKNOWN`. Natija har doim «Bu bankdan olingan tasdiq emas» cheklovi bilan keladi.
- **Test laboratoriyasi** (`lib/rules/lab.ts`) ochiq sahifalar va unit testlar ishlatadigan **aynan shu** funksiyalarni chaqiradi.

## Admin o‘zgarishlari qanday sinxronlanadi

Barcha ochiq sahifalar katalogni `useLiveQuery` orqali o‘qiydi. Admin qoida yoki holatni o‘zgartirsa, shu brauzerdagi ochiq sahifalar darhol yangilanadi. Bu e2e testlarida (A03–A07) tekshirilgan. Boshqa qurilmalarga hech narsa uzatilmaydi.

## Kelajakdagi integratsiyalar uchun joy

Bank yoki to‘lov provayderi, bulutli login va OCR hozir **yo‘q**. Ular uchun shartlar [INTEGRATION_MATRIX.md](INTEGRATION_MATRIX.md) da yozilgan.

Server bo‘lmagani sababli kalitlar uchun joy ham yo‘q: kalitlar hech qachon brauzer kodiga qo‘yilmasligi kerak.
