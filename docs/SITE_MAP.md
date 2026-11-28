# Sayt xaritasi

Har bir marshrut uchun: asosiy amallar, ma’lumot qayerda saqlanadi va qaysi testlar uni tekshiradi.

## Ochiq sahifalar

| Marshrut | Asosiy amallar | Saqlash | Testlar |
|---|---|---|---|
| `/` | Hero CTA'lar, 4 ta tezkor karta, xaridor/sotuvchi tanlovi (`?rol=`), holatlar (6 tasi + «yana»), «Qanday ishlaydi», «Nimalarni qilmaymiz», FAQ | — | T01, T02, T15, Q01–Q03 |
| `/tekshiruv?tab=chek` | Fayl yuklash va ko‘rish, qo‘lda kiritish, «bankda ko‘rdingizmi?» savoli, solishtirish, ishga saqlash, tozalash, namuna | IndexedDB (cases, attachments) | T03, T04 |
| `/tekshiruv?tab=havola` | Havolani tahlil qilish (ochmasdan), QR rasmini o‘qish, namuna QR, nusxalash (tasdiq bilan), dalilga saqlash | IndexedDB | T05, T06 |
| `/tekshiruv?tab=xabar` | Manba, namuna xabarlar, belgilar hisoblagichi, xotiradan qo‘yish, tekshirish, saqlash, murojaatga o‘tish | IndexedDB | T07 |
| `/holatlar` | Qidiruv, kim uchun, toifa, tartib, filtrlarni tozalash | — (katalog IndexedDB'dan o‘qiladi) | T02, A03 |
| `/holatlar/[slug]` | Holatga xos forma yoki tekshiruv, voqealar ketma-ketligi, dalillar ro‘yxati, ishni saqlash | IndexedDB | T08 |
| `/dalillar` | Statistika, filtrlar, eksport, import, ishni o‘chirish, hammasini o‘chirish (2 bosqichli) | IndexedDB | T09–T11 |
| `/dalillar/yangi` | 4 bosqichli usta, avtosaqlash, fayllar, tasdiqlash, qoralama | localStorage (avtosaqlash), keyin IndexedDB | T09, A10 |
| `/dalillar/[id]` | Tahrirlash, status, eksport, o‘chirish. Bo‘limlar: Umumiy, Voqealar, Dalillar, Qaydlar, Checklist | IndexedDB | T09, T10 |
| `/murojaat?case=` | Ish tanlash → faktlar → kimga/kimdan → qoralama (tahrir) → tasdiq → PDF yoki chop etish | IndexedDB (drafts) | T12–T13, A05 |
| `/qollanma` | Qidiruv, mavzular menyusi, maqolalar, FAQ | — | T14, A06 |
| `/manbalar` | Manbalar ro‘yxati va tekshiruv holati | — | T14, A07 |
| `/maxfiylik` | Tushuntirish matni, barcha ma’lumotni o‘chirish | IndexedDB | T14 |
| `/biz-haqimizda` | Loyiha haqida, lokal fikr formasi | IndexedDB (feedback) | T14, A08 |
| boshqa manzillar | 404 sahifasi | — | T14 |

## Admin (LOCAL DEMO)

| Marshrut | Amallar | Testlar |
|---|---|---|
| `/admin` | KPI'lar, 7 kunlik grafik, tizim holati, tezkor amallar, so‘nggi o‘zgarishlar | A01–A02 |
| `/admin/holatlar` | Qo‘shish, tahrirlash, nusxa, arxivlash/tiklash, o‘chirish (faqat o‘zi qo‘shganlarni), tiklash | A03 |
| `/admin/qoidalar` | CRUD, yoqish/o‘chirish, qoidani sinash, eksport/import, tiklash | A04 |
| `/admin/test-lab` | Namuna tanlash, tekshirish, yangi test saqlash, hammasini o‘tkazish (PASS/FAIL/NOT RUN) | A04 |
| `/admin/shablonlar` | CRUD, namuna ko‘rinishi, noma’lum o‘rinbosarni rad etish | A05 |
| `/admin/qollanmalar` | Maqolalar va FAQ CRUD, telefon kengligidagi ko‘rinish | A06 |
| `/admin/manbalar` | CRUD, faqat https, «ko‘rib chiqilgan» sanasi bilan | A07 |
| `/admin/feedback` | Filtr, hal qilish, javob qoralamasi, o‘chirish, eksport | A08 |
| `/admin/integratsiyalar` | Haqiqiy holat, PDF va QR jonli sinovi | A11 |
| `/admin/sozlamalar` | Ilova holati, ko‘rinish, zaxira, tiklash, demo rejimi | A09 |
| `/admin/audit` | Filtr, qidiruv, eksport, tozalash | A10 |
