# Integratsiyalar holati (28.11.2026)

| Integratsiya | Holat | Izoh |
|---|---|---|
| IndexedDB (lokal xotira) | **Ishlaydi** | Brauzerda; serverga chiqmaydi |
| PDF generatori (pdf-lib + DejaVu) | **Ishlaydi** | Brauzerda; rasm ilovalari bilan |
| QR o'quvchi (BarcodeDetector / jsQR) | **Ishlaydi** | Brauzerda; havola ochilmaydi |
| **Google Gemini API** | **Lokal dev'da ishlaydi** (haqiqiy sinov: 28.11.2026, `gemini-3.5-flash-lite`, health 691–1268 ms) | Faqat server orqali va foydalanuvchi roziligi bilan. **Production'da sukut bo'yicha yopiq.** Batafsil: `GEMINI_INTEGRATION_PLAN.md` |
| Lokal OCR | Ulanmagan | Ixtiyoriy o'qish faqat Gemini orqali |
| Bank / to'lov API | **Ulanmagan** (reja) | Shartnoma, server kalitlari va faqat sotuvchining o'z tranzaksiyalari bo'lgandagina mumkin |
| Google Safe Browsing / Web Risk | Ulanmagan | Safe Browsing faqat notijorat foydalanish uchun; tijoratda Web Risk kerak (`GLOBAL_BENCHMARK.md`) |
| Davlat organiga yuborish | **Yo'q** | Foydalanuvchi PDF'ni o'zi topshiradi |
| Bulutli login va markaziy baza | Yo'q | Admin — LOCAL DEMO |
| E-mail / SMS | Yo'q | — |
| Deploy (Vercel) | **Qilinmagan** | Foydalanuvchi ko'rsatmasiga binoan |

Admin'da ko'rish: `/admin/integratsiyalar` («Hozir lokal ishlaydi» / «Hali ulanmagan» guruhlari va alohida Gemini kartasi).
