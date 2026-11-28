# Qabul matritsasi (Acceptance Matrix)

## Qanday sinalgan

- **Muhit:** Windows 10, Google Chrome (Playwright `channel: chrome`), `next start` (production build).
- **Har bir test toza profil bilan:** yangi brauzer konteksti, bo‘sh IndexedDB.
- **Dalillar:**
  - [evidence/e2e-results.txt](evidence/e2e-results.txt) — har bir e2e testning natijasi;
  - [evidence/unit-tests.txt](evidence/unit-tests.txt) — 113 ta unit test (28.11.2026);
  - [evidence/v6/e2e-final.log](evidence/v6/e2e-final.log), [evidence/v6/e2e-results.json](evidence/v6/e2e-results.json) — 57 ta e2e (V6 yakuni);
  - [evidence/gemini/](evidence/gemini/) — Gemini real sinovlari (dev, NAMUNA);
  - [evidence/checks.txt](evidence/checks.txt) — lint, typecheck, build;
  - [evidence/screenshots/](evidence/screenshots/) — skrinshotlar.

## Status belgilari

| Status | Ma’nosi |
|---|---|
| **PASS** | Avtomatik test haqiqatan bajarildi va o‘tdi |
| **NOT RUN** | Sinalmagan |
| **NOT MEASURED** | O‘lchanmagan |
| **BLOCKED** | Tashqi ruxsat yoki resurs kerak |

## V6 va Gemini (28.11.2026) — qisqa

| FEATURE | TEST | STATUS | EVIDENCE |
|---|---|---|---|
| T001–T040 (V6 talablari) | e2e + unit | **38 PASS, 2 QISMAN** (T037 zoom va kontrast, T038 stress) | [V6_FUNCTIONAL_MATRIX.md](V6_FUNCTIONAL_MATRIX.md) |
| Fayl thumbnail ≤ 160 px, lightbox | e2e V01, V02 | PASS | evidence/v6/after |
| CLS ≤ 0,1 (tekshiruv, murojaat, usta, holatlar) | e2e V03 | PASS | V6_PERFORMANCE_REPORT |
| Chek: mos / farq 100 000 / ma'lumot yetmaydi | e2e V04, unit | PASS | — |
| Xavfli sxema, QR turlari, QR bo'lmagan rasm | e2e V05 | PASS | — |
| PDF rasm ilovalari | e2e V06 | PASS | evidence/v6/pdf |
| Gemini: production'da yopiq, rozilisiz so'rov yo'q, origin 403 | e2e AI01 | PASS | — |
| Gemini: PII maskalash preview | e2e AI02 | PASS | — |
| Gemini: haqiqiy API (chek rasmi, 3 xabar, havola, qoralama, health) | `scripts/gemini-smoke.mjs` | PASS (REAL) | evidence/gemini/smoke.json |
| Gemini: Chrome UI (desktop + mobil, admin sinovi, audit) | `scripts/gemini-ui-check*.mjs` | PASS 21/21 + 12/12 (REAL) | evidence/gemini/ui-check*.json |
| Gemini: AI test matritsasi (A–H) | — | [GEMINI_TEST_MATRIX.md](GEMINI_TEST_MATRIX.md) | — |
| Lighthouse | — | NOT MEASURED | — |

## Ochiq sahifalar

| FEATURE | ROUTE | INPUT | EXPECTED | ACTUAL | TEST | STATUS | EVIDENCE |
|---|---|---|---|---|---|---|---|
| Hero CTA'lar | `/` | Tugmalarni bosish | Har biri to‘g‘ri marshrutga o‘tadi | Mos | T01 | PASS | e2e-results.txt |
| 4 ta tezkor karta | `/` | — | `tab=chek/xabar/havola`, `/dalillar/yangi` | Mos | T01 | PASS | 〃 |
| Mobil menyu | `/` @375px | Hamburger → havola | Ochiladi, o‘tadi, yopiladi | Mos | T01 | PASS | 〃 |
| Xaridor/sotuvchi tanlovi | `/?rol=` | Sotuvchi | URL o‘zgaradi, tavsiyalar va holatlar filtrlanadi | Mos | T02 | PASS | 〃 |
| «Yana N ta holat», «Barchasini ko‘rish» | `/` | Bosish | 6 → 10 → 6 ta, `/holatlar` | Mos | X07 | PASS | 〃 |
| Footer havolalari | Barcha sahifalar | — | 7 ta havola to‘g‘ri | Mos | X07 | PASS | 〃 |
| «Nimalarni qilmaymiz», ishonch qatori | `/` | — | Cheklovlar ko‘rinadi | Mos | T01 | PASS | 〃 |
| Tekshiruv bo‘limlari va deep-link | `/tekshiruv?tab=` | Bo‘limni almashtirish | URL va panel mos | Mos | T03–T07 | PASS | 〃 |
| Chek: faylni yuklash va ko‘rish | `?tab=chek` | PNG | Rasm ko‘rinadi | Mos | T03 | PASS | 〃 |
| Chek: noto‘g‘ri fayl | `?tab=chek` | .exe, soxta .png | Sababi bilan rad etiladi | Mos | T04 | PASS | 〃 |
| Chek: solishtirish | `?tab=chek` | Summalar mos emas | MISMATCH, «bank tasdig‘i emas» | Mos | T03 | PASS | 〃 |
| Chek: bank tekshirilmagan | `?tab=chek` | «Tekshirmadim» | UNKNOWN, ogohlantirish | Mos | T04 | PASS | 〃 |
| Chek: validatsiya | `?tab=chek` | Bo‘sh summa | Xato matni | Mos | T04 | PASS | 〃 |
| Chek: namuna va qayta boshlash | `?tab=chek` | Namuna → Yangi | Maydonlar tozalanadi | Mos | X08 | PASS | 〃 |
| Chek: OCR | `?tab=chek` | — | «Ulanmagan» deb halol aytiladi | Mos | T04 | PASS | 〃 |
| Natijani ishga saqlash | Tekshiruv | Yangi ish | Ish, qayd va fayl saqlanadi, refreshdan keyin ham qoladi | Mos | T03 | PASS | 〃 |
| Havola tahlili | `?tab=havola` | `https://bank.uz@192.0.2.5/...` | `@` va IP belgilari, so‘rov yo‘q | Mos, tashqi so‘rov 0 | T05 | PASS | 〃 |
| Havola emas | `?tab=havola` | «bu havola emas» | insufficient | Mos | T05 | PASS | 〃 |
| QR o‘qish | `?tab=havola` QR | Namuna QR | Matn ko‘rinadi, havola bosilmaydi, so‘rov yo‘q | Mos | T06 | PASS | 〃 |
| QR ichida oddiy matn | 〃 | Matnli QR | «Tur: Matn» | Mos | T06 | PASS | 〃 |
| Nusxalash (tasdiq bilan) | 〃 | Bosish → tasdiq | Buferga yoziladi | Mos | X01 | PASS | 〃 |
| Xabar: belgi, sabab, tavsiya | `?tab=xabar` | Namuna | otp-code, yuqori daraja | Mos | T07 | PASS | 〃 |
| Xabar: belgi topilmadi | 〃 | Oddiy matn | «xavfsizlik kafolati emas» | Mos | T07 | PASS | 〃 |
| Xabar: XSS | 〃 | `<img onerror>` | Matn sifatida ko‘rsatiladi, bajarilmaydi | Mos | T07 | PASS | 〃 |
| Xabar: xotiradan qo‘yish, tozalash | 〃 | Bufer | Matn qo‘yiladi va tozalanadi | Mos | X01 | PASS | 〃 |
| Holatlar katalogi: qidiruv va filtrlar | `/holatlar` | Qidiruv, kim uchun, toifa, alifbo | Mos natija, bo‘sh holat, tozalash | Mos | T02, X07 | PASS | 〃 |
| 10 ta holat sahifasi | `/holatlar/[slug]` | Har biri | Sarlavha va CTA | Mos | T02 | PASS | 〃 |
| 10 ta holat: to‘g‘ri va noto‘g‘ri kiritish | 〃 | Bo‘sh / namuna | Xato / ish saqlanadi | 10 ta ish | T08 | PASS | 〃 |
| Noma’lum holat | `/holatlar/xyz` | — | «Topilmadi» | Mos | T02 | PASS | 〃 |
| Usta: validatsiya va avtosaqlash | `/dalillar/yangi` | Bo‘sh / qisqa / «abc» | Xatolar; refreshdan keyin sarlavha saqlanadi | Mos | T09 | PASS | 〃 |
| Usta: fayllar (tanlash va sudrab tashlash) | 〃 | PNG | Ro‘yxatga qo‘shiladi | Mos | T09, X08 | PASS | 〃 |
| Usta: tasdiq, saqlash, qoralama, tozalash | 〃 | — | Tasdiqsiz rad etiladi; qoralama holati; tozalanadi | Mos | T09, X08 | PASS | 〃 |
| Ishlar ro‘yxati: statistika, filtrlar, menyu | `/dalillar` | Status, toifa, qidiruv | Mos; menyu amaldan keyin yopiladi | Mos | X03, X09 | PASS | 〃 |
| Eksport, import, buzilgan import | `/dalillar` | JSON | Fayl baytlari aynan tiklanadi; buzilgan fayl rad etiladi | Mos | T11 | PASS | 〃 |
| Hammasini o‘chirish (2 bosqich) | `/dalillar` | — | Bo‘sh, refreshdan keyin ham | Mos | T11 | PASS | 〃 |
| Ish: tahrirlash va validatsiya | `/dalillar/[id]` | Noto‘g‘ri / to‘g‘ri summa | Xato / saqlanadi | Mos | T10 | PASS | 〃 |
| Ish: voqealar CRUD | 〃 | Qo‘shish, tahrirlash, o‘chirish | Tartiblangan ro‘yxat | Mos | T09, X03 | PASS | 〃 |
| Ish: dalillar CRUD | 〃 | Yuklash, nomlash, o‘chirish | Mos | Mos | T10 | PASS | 〃 |
| Ish: qaydlar | 〃 | O‘chirish | Bo‘sh holat | Mos | X03 | PASS | 〃 |
| Ish: checklist → «tayyor» | 〃 | Belgilash, qo‘shish, o‘chirish | Status «Murojaatga tayyor» | Mos | T10, X03 | PASS | 〃 |
| Ish: status tarixi, eksport, o‘chirish | 〃 | — | Tarix yoziladi; fayl yuklanadi; «Ish topilmadi» | Mos | T10, X03 | PASS | 〃 |
| Murojaat: ish yo‘q | `/murojaat` | — | «Yangi ish yaratish» | Mos | T12b | PASS | 〃 |
| Murojaat: yetishmayotgan faktlar, validatsiya | `/murojaat?case=` | — | Ro‘yxat va xatolar | Mos | T12 | PASS | 〃 |
| Murojaat: qoralama, tahrir, saqlash | 〃 | Shablon | Matn, refreshdan keyin tiklanadi | Mos | T12 | PASS | 〃 |
| PDF yuklab olish | 〃 | Tasdiq | A4, ko‘p sahifa, o‘zbek lotin va kirill, «NAMUNA», sahifa raqami | PDF qayta o‘qib tekshirildi | T13 | PASS | 〃 |
| Chop etish | 〃 | Tasdiq | `window.print()` chaqiriladi | Mos | X02 | PASS | 〃 |
| Qo‘llanma: qidiruv va hash havola | `/qollanma` | «OTP», `#slug` | Mos | Mos | T14 | PASS | 〃 |
| Manbalar: holat va `rel` | `/manbalar` | — | «Tekshirilsin», `noopener` | Mos | T14 | PASS | 〃 |
| Maxfiylik: barchasini o‘chirish | `/maxfiylik` | — | 2 → 0 | Mos | X09 | PASS | 〃 |
| Fikr formasi (lokal) | `/biz-haqimizda` | Bo‘sh / matn | Xato / saqlanadi | Mos | A08 | PASS | 〃 |
| 404 | `/xyz` | — | 404 status, foydali havolalar | Mos | T14 | PASS | 〃 |
| Konsol, hydration va 404 resurslar | 15 ta ochiq va 11 ta admin marshrut | — | Xato yo‘q | 0 | T15, A13 | PASS | 〃 |

## Admin (LOCAL DEMO)

| FEATURE | ROUTE | INPUT | EXPECTED | ACTUAL | TEST | STATUS | EVIDENCE |
|---|---|---|---|---|---|---|---|
| LOCAL DEMO belgisi va izohi | `/admin/*` | — | Har sahifada | Mos | A01 | PASS | e2e-results.txt |
| KPI va grafik (haqiqiy lokal ma’lumot) | `/admin` | Bo‘sh → namuna | 0 → 2, bo‘sh holat → grafik | Mos | A01–A02 | PASS | 〃 |
| Tezkor qidiruv, menyuni yig‘ish, mobil menyu | Qobiq | — | Mos | Mos | X04, A12 | PASS | 〃 |
| Holatlar CRUD, nusxa, arxiv, tiklash | `/admin/holatlar` | — | Ochiq sayt shu brauzerda yangilanadi | Mos | A03, X04 | PASS | 〃 |
| Qoidalar: yoqish/o‘chirish, CRUD, xavfli regex, sinash | `/admin/qoidalar` | — | Ochiq tekshiruv va laboratoriya o‘zgaradi | Mos | A04 | PASS | 〃 |
| Qoidalar: eksport, import, tiklash, filtr | 〃 | JSON | 18 ta qoida | Mos | X04, X10 | PASS | 〃 |
| Test laboratoriyasi | `/admin/test-lab` | Namuna, yangi test | PASS/FAIL haqiqatan hisoblanadi | 17/17 PASS | A04, X10 | PASS | 〃 |
| Shablonlar: tahrir, `{{evil}}`, arxiv | `/admin/shablonlar` | — | Murojaat matni o‘zgaradi; rad etiladi; ro‘yxatdan yo‘qoladi | Mos | A05, X10 | PASS | 〃 |
| Qo‘llanma va FAQ | `/admin/qollanmalar` | Tahrirlash, yashirish, qo‘shish | `/qollanma` va `/` yangilanadi | Mos | A06, X04 | PASS | 〃 |
| Manbalar: https, sana, arxiv | `/admin/manbalar` | — | Validatsiya; `/manbalar` yangilanadi | Mos | A07, X10 | PASS | 〃 |
| Fikrlar | `/admin/feedback` | Hal qilish, javob qoralamasi, eksport, o‘chirish | Mos | Mos | A08, X05 | PASS | 〃 |
| Integratsiyalar: haqiqiy holat, PDF va QR sinovi | `/admin/integratsiyalar` | — | ULANMAGAN / REJADA / ISHLAYAPTI | Mos | A11 | PASS | 〃 |
| Sozlamalar: ko‘rinish, zaxira, tiklash, namuna | `/admin/sozlamalar` | — | Refreshdan keyin saqlanadi; tiklanadi | Mos | A09, X05, X06 | PASS | 〃 |
| Katalogni to‘liq zaxiradan tiklash | 〃 | JSON va «katalog» belgisi | Holat sarlavhasi qaytadi | Mos | X06 | PASS | 〃 |
| Audit: shaxsiy ma’lumotsiz, filtr, eksport, tozalash | `/admin/audit` | — | Ish matni va karta raqami yo‘q | Mos | A10, X05, X10 | PASS | 〃 |

## Rang rejimlari

| FEATURE | ROUTE | INPUT | EXPECTED | ACTUAL | TEST | STATUS | EVIDENCE |
|---|---|---|---|---|---|---|---|
| «Avtomatik» qurilmaga ergashadi | `/` | Qurilma rejimi: yorug‘ → qorong‘i | Sahifa darhol almashadi | Mos | M01 | PASS | e2e-results.txt |
| Tanlov saqlanadi va JS’dan oldin qo‘llanadi | `/` → `/holatlar` | «Qorong‘i», JS bloklangan | `data-theme=dark` | Mos | M02 | PASS | 〃 |
| Ochiq sayt va admin uchun umumiy tanlov; «Yorug‘» qurilmadan ustun | `/`, `/admin` | Almashtirish | Mos | Mos | M02 | PASS | 〃 |
| Mobil menyu, admin mobil menyusi, admin sozlamalari | 375px, `/admin/sozlamalar` | Almashtirish | Mos; kichik ekranda header’da yashiringan | Mos | M03 | PASS | 〃 |
| Chop etishda doim yorug‘ | `/maxfiylik` | print media | Oq fon, to‘q matn | Mos | M04 | PASS | 〃 |
| Qorong‘i rejim: 18 marshrut × 320/768/1440px | — | — | Siljish yo‘q, konsol xatosi yo‘q | Mos | M05 | PASS | screenshots/dark-*.png |
| Kontrast | — | — | ≥ 4.5:1 | Barcha asosiy juftlar | Hisob | PASS | UX_DESIGN_SYSTEM.md |

## Sifat

| FEATURE | EXPECTED | ACTUAL | TEST | STATUS | EVIDENCE |
|---|---|---|---|---|---|
| Responsive, 9 ta kenglik × 20 ta marshrut | Gorizontal siljish yo‘q | Yo‘q (avval 320px'da 16px xato topilib, tuzatildi) | Q01–Q02 | PASS | 〃 |
| Dialog 320px ekranga sig‘adi, Esc bilan yopiladi | Mos | Mos | Q01 | PASS | 〃 |
| Skip-link, fokus, tugmalar ≥ 36px | Mos | Mos | Q03 | PASS | 〃 |
| Skrinshotlar 375px va 1440px | Haqiqiy fayllar | 10 ta | Q01 | PASS | screenshots/ |
| Unit testlar (dvigatel, chek, PDF, zaxira, xavfsizlik) | O‘tadi | 63/63 | Vitest | PASS | unit-tests.txt |
| Lint, typecheck, production build | Xatosiz | Xatosiz | CLI | PASS | checks.txt |
| Maxfiy kalitlar repo va bundle'da | Yo‘q | Topilmadi | grep | PASS | secret-scan.txt |
| Lighthouse (performance, a11y, SEO) | ≥ 90 | — | — | NOT MEASURED | — |
| Safari / iOS, Firefox | — | Faqat Chrome sinalgan | — | NOT RUN | — |
| Ekran o‘qituvchi (NVDA/VoiceOver) | — | — | — | NOT RUN | — |
| Internetdagi havola, inkognitoda ochilishi | — | Deploy qilinmagan | — | BLOCKED | DEPLOYMENT.md |
| 3 daqiqalik hakam demosini jonli yozib olish | — | Ssenariy tayyor, yozib olinmagan | — | NOT RUN | VIDEO_DEMO_SCRIPT.md |

## Test topgan va tuzatilgan xatolar

1. Ikki bosqichli tasdiq oynasi ikkinchi bosqichni ko‘rsatmasdi (native `close` hodisasi). A09.
2. 320px kenglikda bosh sahifa 16px kengayib ketardi. Q01–Q02.
3. Mobil header'dagi tugma yashirilmasdi: `hidden` va `inline-flex` to‘qnashuvi. Skrinshotda topildi.
4. Favicon yo‘qligi sababli 404 so‘rov bo‘lardi. T15, A01.
5. Katalog yuklanguncha arxivlangan holat bir lahza ko‘rinardi. A03.
6. Ish kartasidagi menyu amal bajarilgandan keyin ochiq qolardi. X03.
7. Yorug‘ rejimdagi sariq ogohlantirish matni kontrasti 3.64:1 edi — 4.89:1 ga ko‘tarildi.
8. Mavzu tanlagichi 375px’da yashirilmasdi (`hidden` va `inline-flex` to‘qnashuvi). M03, M05.
