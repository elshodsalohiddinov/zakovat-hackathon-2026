# Xavfsizlik va maxfiylik

## Tahdid modeli (MVP doirasida)

| Xavf | Himoya | Tekshiruv |
|---|---|---|
| Foydalanuvchi dalillari serverga sizib chiqishi | Server tomonda API yo‘q; barcha ishlov brauzerda. Fayllar IndexedDB'da Blob ko‘rinishida saqlanadi | T05 va T06 da tashqi so‘rovlar kuzatildi — bo‘sh |
| Zararli havolani ochish yoki unga so‘rov yuborish (SSRF/phishing) | Havola va QR mazmuni faqat matn sifatida ko‘rsatiladi. `<a>`, `fetch`, `iframe` yo‘q. Nusxalashdan oldin tasdiq so‘raladi | T05, T06 (192.0.2.x ga so‘rov yo‘q, havola yo‘q) |
| XSS: kiritilgan HTML bajarilishi | React matnni escape qiladi. `dangerouslySetInnerHTML` faqat bitta joyda ishlatiladi: `app/layout.tsx` dagi o‘zgarmas mavzu skripti (`lib/theme.ts`). Unga foydalanuvchi matni tushmaydi. Qo‘llanma matni xavfsiz mini-parser orqali chiqariladi (`SafeText`) | T07: `<img onerror>` bajarilmadi |
| Zararli fayl yuklanishi | Kengaytma, MIME va birinchi baytlar (magic bytes) tekshiriladi. Hajmi eng ko‘pi 8 MB. Faqat PNG, JPEG, WebP va PDF qabul qilinadi | T04 (.exe va soxta .png rad etildi), unit test |
| Admin regex qoidasi sahifani osib qo‘yishi (ReDoS) | Uzunlik ≤ 200. Ichma-ich takrorlash, masalan `(a+)+`, rad etiladi. Noto‘g‘ri qoida o‘tkazib yuboriladi. Matn 5000 belgi bilan cheklangan | Unit testlar, A04 |
| Shablon orqali kod bajarilishi | Faqat oq ro‘yxatdagi `{{...}}` o‘rinbosarlar ishlaydi. Almashtirish bir o‘tishda bajariladi, qo‘yilgan matn qayta ishlanmaydi | Unit testlar, A05 |
| Buzilgan yoki zararli zaxira fayl | Zod sxemasi, versiya tekshiruvi, egasiz faylni rad etish, ustidan yozishdan oldin rozilik so‘rash | Unit testlar, T11 |
| Maxfiy ma’lumot auditga tushishi | Audit faqat texnik xulosani yozadi (ID, amal). Ish matni yozilmaydi | A10: «MAXFIY-MATN» va karta raqami auditda yo‘q |
| Clickjacking va MIME sniffing | `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy` sarlavhalari | `next.config.ts` |

## Hech qachon so‘ralmaydi va saqlanmaydi

SMS kod (OTP), PIN, CVV, bank logini va paroli. Sayt bularni so‘ramaydi. Formalarda bunday maydon yo‘q.

## Shaxsiy ma’lumot (PII)

- Ism, aloqa ma’lumoti va dalillar foydalanuvchi qurilmasida qoladi.
- Eksport fayli **shifrlanmagan**. Bu haqda UI'da ogohlantirish bor.
- Namoyish uchun «NAMUNA» ma’lumotlar bor va ular hamma joyda belgilangan.
- Maxfiylik sahifasi kodning haqiqiy xatti-harakatiga mos yozilgan. Cookie va analitika yo‘q. Hosting jurnallari DalilBox nazoratida emasligi ochiq aytilgan.

## Ma’lum cheklovlar

- **Admin panel himoyalanmagan, lekin bu xavf emas.** U faqat foydalanuvchining o‘z brauzeridagi demo katalogni o‘zgartiradi va global ma’lumotga ega emas.
- **IndexedDB shifrlanmagan.** Qurilmaga kira oladigan odam ma’lumotni ko‘ra oladi.
- **Content-Security-Policy hali sozlanmagan.** Next.js inline skriptlari uchun nonce kerak bo‘ladi. Bu keyingi bosqich ishi.
- **Lighthouse va avtomatik xavfsizlik skaneri ishga tushirilmagan: NOT MEASURED.**
- **Maxfiy kalitlar tekshiruvi:** repozitoriy va build `.env`, `sk-`, `AKIA`, `ghp_` kabi naqshlar bo‘yicha qidirildi — topilmadi ([evidence/secret-scan.txt](evidence/secret-scan.txt)).
