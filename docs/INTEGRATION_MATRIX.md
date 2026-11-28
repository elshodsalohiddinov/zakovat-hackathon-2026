# Integratsiyalar matritsasi

Bu jadval saytning `/admin/integratsiyalar` sahifasi bilan bir xil. Holatlar haqiqiy, oshirib ko‘rsatilmagan.

| # | Integratsiya | Holat | Dalil yoki izoh |
|---|---|---|---|
| A | Lokal xotira (IndexedDB, Dexie) | **ISHLAYAPTI** | T03, T09–T11 e2e testlari, refreshdan keyin ma’lumot saqlanadi |
| B | PDF generatori (pdf-lib + DejaVu Sans) | **ISHLAYAPTI** | Unit test PDF'ni qayta o‘qib, lotin va kirill harflarini tekshiradi. E2E T12–T13: haqiqiy yuklab olingan PDF, ko‘p sahifali, «NAMUNA» belgisi bilan |
| C | QR o‘quvchi (jsQR) | **ISHLAYAPTI** | E2E T06: namuna QR va testda yaratilgan matnli QR. Havola ochilmaydi |
| D | OCR (rasmdan matn o‘qish) | **ULANMAGAN** | Ma’lumot qo‘lda kiritiladi. OCR qo‘shilsa ham, u bank tasdig‘i bo‘lmaydi |
| E | LLM / AI provayder | **ULANMAGAN** | Kalit yo‘q, foydalanuvchi roziligi mexanizmi yo‘q. Tekshiruv faqat izohli qoidalar bilan ishlaydi |
| F | Bank / NBU / UZCARD / HUMO / Click / Payme / Uzum | **REJADA** | Hozir to‘lovni bankdan tekshirish YO‘Q. Logo va «rasmiy hamkor» yozuvi ishlatilmagan |
| G | Bulutli login + ma’lumotlar bazasi (masalan, Supabase) | **REJADA** | Foydalanuvchi akkauntlari va markaziy baza yo‘q |
| H | E-mail / SMS xabarnoma | **REJADA** | Hech qanday xabar yuborilmaydi |
| I | Vercel deploy | **QILINMAGAN** | Alohida ruxsat va login kerak. [DEPLOYMENT.md](DEPLOYMENT.md) ga qarang |

## Bank yoki to‘lov integratsiyasi qachon mumkin bo‘ladi

Quyidagilarning **barchasi** bajarilgandagina:

1. Provayder bilan rasmiy shartnoma va yozma ruxsat bor.
2. Provayderning rasmiy, versiyalangan merchant API hujjatlari bor.
3. Kalitlar faqat serverda saqlanadi, hech qachon brauzer kodida emas.
4. Faqat sotuvchining **o‘z** tranzaksiyalari tekshiriladi, begona odam cheki emas.
5. Webhook imzosi tekshiriladi, takroriy so‘rovlardan (replay) himoya, idempotentlik, timeout va qayta urinish mavjud.
6. ID, summa, valyuta, qabul qiluvchi va status serverda solishtiriladi. Audit yuritiladi, eng kam huquq tamoyiliga amal qilinadi.
7. Karta raqami, CVV, OTP va parol saqlanmaydi.
8. Ishga tushirish tartibi: sandbox → test → xavfsizlik tekshiruvi → production.
9. Ruxsat bo‘lmaguncha saytda «avtomatik tekshirish» tugmasi bo‘lmaydi.

## Kelajakdagi interfeyslar (hozir kodda yo‘q, faqat reja)

| Interfeys | Natija |
|---|---|
| `PaymentVerificationProvider.verifyMerchantPayment(orderId, ref)` | CONFIRMED, NOT_FOUND, PENDING yoki ERROR. Faqat ruxsat etilgan merchant doirasida |
| `OcrProvider.extractText(file)` | Brauzerda ishlaydi, ishonch darajasi haqida izoh bilan |
| `CloudRepository` | Auth va RLS bilan; hozir yoqilmagan |

Hozir mavjud va ishlatilayotganlari:

- `compareReceipt` — chek solishtiruvi;
- `analyzeText` / `analyzeUrl` — matn va havola dvigateli;
- `buildPdf` — PDF generatori;
- Dexie repozitoriysi — lokal xotira.
