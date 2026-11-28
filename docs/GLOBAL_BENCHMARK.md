# Global benchmark (o'rganish uchun, nusxa emas)

Sana: 28.11.2026. Maqsad: dunyodagi o'xshash servislardan **naqsh** (pattern) o'rganish va ularni DalilBox'ga **halol** qo'llash. Hech bir servisning nomi, logotipi, matni yoki dizayni ko'chirilmagan.

**Tekshiruv usuli:**
- «Tekshirildi» — shu sessiyada WebSearch orqali servisning o'z sahifalaridan tasdiqlangan.
- «Tavsif» — V4 prompt'dagi tavsif yoki keng ma'lum hujjat; bu sessiyada sahifa qayta ochilmagan.

| # | Servis | Holat | Kuzatilgan naqsh | DalilBox'da qanday qo'llandi | Ataylab QILINMAGAN |
|---|---|---|---|---|---|
| 1 | Resolver (UK) | **Tekshirildi** | Bepul shikoyat vositasi. Har bir ish uchun case file: hujjat yuklash, xatlar, eslatmalar, qaydlar. Kerak bo'lsa ombudsmanga eskalatsiya. | Ish sahifasi: voqealar, dalil thumbnail grid'i, checklist, qaydlar, status tarixi, eksport va murojaat PDF. | Rasmiy organga yuborish yoki «tan olingan» deb ko'rsatish — bunday hamkorlik yo'q. |
| 2 | ScamShield (Singapur) | **Tekshirildi** | Kirishlar: raqam, xabar (skrinshot ham), havola. Ma'lum firibgarliklar bilan solishtiradi. «Xavfsiz» natija ham ehtiyotkorlik bilan izohlanadi. App'dagi hisobot politsiya arizasi emas. | Tekshiruv markazi: 3 ta kirish (chek, havola/QR, xabar) → natija → «Nima tekshirilmadi» → keyingi qadam. «Belgi topilmadi» «xavfsiz» degani emasligi aytiladi. | Davlat qora ro'yxati yoki politsiyaga avtomatik hisobot — DalilBox'da yo'q. |
| 3 | Bitdefender Scamio | **Tekshirildi** (marketing sahifalari) | Bepul AI chatbot: matn, havola, QR, skrinshot. Qoidalar va o'z firibgarlik bazasi. Akkaunt talab qiladi. | Multi-input UX. Ixtiyoriy Gemini tahlili faqat rozilik bilan; AI natijasi lokal qoidalardan alohida belgilanadi. | Reputatsiya bazasi bor deb ko'rsatish; akkaunt talab qilish. |
| 4 | ScamAdviser | Tavsif | Bitta aniq birinchi harakat: sayt manzilini kiritish. | Havola tabida bitta maydon va bitta CTA; natija sabablar bilan. | «Ishonch balli» yoki foiz — o'ylab topilmaydi. |
| 5 | VirusTotal | Tavsif | Hisobotda tekshiruv turi, manba, sana va natija alohida ko'rsatiladi. | Natijada qoidalar dvigateli versiyasi, sana, manba havolasi va «Nima tekshirilmadi» bloki. AI natijasida model nomi. | API kalitsiz antivirus natijasini ko'rsatish. |
| 6 | Google Safe Browsing | **Tekshirildi** | API faqat **notijorat** foydalanish uchun; tijorat uchun Web Risk API. Google atributsiyasi qoidalari bor. | Kelajak adapteri sifatida hujjatlashtirildi. Hozir ulanmagan va UI'da shunday yoziladi. | Mock'ni haqiqiy reputatsiya deb ko'rsatish. |
| 7 | FTC ReportFraud (AQSh) | Tavsif | Firibgarlik haqida tuzilgan ma'lumot yig'ish va yuborishdan oldin ko'rib chiqish. | Murojaat: faktlar → kimga/kimdan → qoralama → tasdiq. A4 ko'rinish yonma-yon. | AQSh yoki boshqa agentlikka yuborish. |
| 8 | Raqobat qo'mitasi (UZ) — iste'molchi murojaati tizimi | Tavsif | O'zbekistondagi rasmiy murojaat kanali. | Foydalanuvchi PDF'ni **o'zi** topshiradi; manbalar sahifasida havola «tekshirilsin» belgisi bilan. | «Avtomatik yuborildi» deyish. |
| 9 | GOV.UK Design System | Tavsif | Bosqichli forma, xato xulosasi, «javoblarni tekshiring», upload naqshlari. | Ish ustasi (4 bosqich), chek (2 bosqich + natija), xato matnlari, tasdiqlash bosqichi. | — |
| 10 | NN/g — kognitiv yuk | Tavsif | Struktura, shaffoflik, aniqlik, yordam; progressive disclosure. | `details` bilan yig'iladigan tafsilotlar, «Batafsil», 3 tadan keyin «Yana N ta belgi», kompakt kartalar. | — |
| 11 | W3C WCAG 2.2 | Tavsif | Klaviatura, fokus, kontrast, nishon o'lchami (2.5.8). | 44px tugmalar, fokus qaytishi (lightbox, menyular, Esc), `aria-live` natijalar, `prefers-reduced-motion`. | To'liq AA auditi o'tkazilmagan (qisman tekshiruv). |
| 12 | web.dev Core Web Vitals | Tavsif | LCP, INP, CLS (yaxshi: CLS ≤ 0,1). | CLS sababi topilib tuzatildi (Suspense → server `searchParams`). O'lchov `scripts/v6-perf.mjs` da. | Lighthouse balli — o'lchanmagan. |
| 13 | Next.js production checklist | Tavsif | Server/client chegarasi, code splitting. | Gemini SDK faqat serverda (`server-only`, dinamik import). Client bundle'da SDK yo'qligi tekshirilgan. | — |
| 14 | OWASP File Upload | Tavsif | Tur, hajm, MIME/signatura, xavfsiz qayta ishlash. | Magic-bytes sniff, 15 MB limit, HEIC uchun aniq xabar. AI'ga faqat qayta chizilgan JPEG/PNG va signatura+o'lcham server tekshiruvi. | «Virus tekshirildi» deyish — antivirus yo'q. |
| 15 | Playwright visual comparison | Tavsif | Deterministik viewport, skrinshot dalili. | `docs/evidence/v6/before` va `after` (375/1440), o'lcham tasdiqlari (`thumb ≤ 160px`, CLS). | Piksel-regression snapshot to'plami — qo'shilmagan. |
| 16 | MDN `canvas.toBlob` | Tavsif | Sifat parametri bilan lossy blob. | Thumbnail: 320px WebP 0.82. AI uchun maskalangan JPEG 0.88. Asl dalil o'zgarmaydi. | — |

## Asosiy xulosalar

1. Eng kuchli naqsh — **bitta vazifa → bitta kirish → izohli natija → keyingi qadam** (ScamShield, ScamAdviser). DalilBox'ning tekshiruv markazi shu yo'lga qayta qurildi.
2. Ishonchli servislar «xavfsiz» natijani ham ehtiyot bilan beradi. DalilBox'da «Belgi topilmadi — xavfsizlik kafolati emas» doimiy yoziladi.
3. Reputatsiya va qora ro'yxat (Safe Browsing, VirusTotal, ScamShield) ruxsat, kalit va litsenziya talab qiladi. DalilBox ularni taqlid qilmaydi va kelajak adapteri sifatida qayd etadi.
4. Resolver'ning kuchi — case file. DalilBox'da bu lokal (IndexedDB) va eksport orqali; markaziy server yo'q.

Manbalar (tekshirilganlar):
- [scamshield.gov.sg — How to check for scams](https://scamshield.gov.sg/check-for-scams/how-to-check-for-scams-on-scamshield-app/)
- [guide.scamshield.gov.sg](https://guide.scamshield.gov.sg/using-scamshield/check-for-scams)
- [bitdefender.com/consumer/scamio](https://www.bitdefender.com/en-us/consumer/scamio)
- [Safe Browsing — Usage limits](https://developers.google.com/safe-browsing/v4/usage-limits)
- [Safe Browsing — Terms](https://developers.google.com/safe-browsing/terms)
- [resolver.co.uk — Resolver complaints](https://www.resolver.co.uk/service_types/resolver-complaints)
- [resolver.co.uk — finance complaints](https://www.resolver.co.uk/complaints/finance-complaints)
