# Progress

Oxirgi yangilanish: 2026-11-28.

| Faza | Holat | Izoh |
|---|---|---|
| F0 Audit | ✅ | Repo bo‘sh edi: faqat README va .gitignore. Node 24.19, npm 11.17, Chrome o‘rnatilgan. Paket versiyalari `npm view` bilan tekshirildi |
| F1 Dizayn | ✅ | Ranglar, shriftlar, ochiq sahifalar va admin qobig‘i, bosh sahifa, 404 |
| F2 Holatlar | ✅ | 10 ta holat, katalog, holat sahifalari va formalar |
| F3 Xavf tahlili | ✅ | Tekshiruv markazining 3 bo‘limi, qoidalar dvigateli, chek solishtiruvi, havola tahlili, QR |
| F4 Ishlar | ✅ | IndexedDB, CRUD, usta, fayllar, voqealar, eksport/import, o‘chirish |
| F5 Murojaat | ✅ | Qoralama, xavfsiz shablon, Unicode PDF, chop etish; qo‘llanma, manbalar, maxfiylik, «Biz haqimizda» |
| F6 Admin | ✅ | 11 ta bo‘lim, shu brauzerda sinxronlanadi, test laboratoriyasi, integratsiyalar, sozlamalar, audit |
| F7 Sayqal | ✅ | Responsive xatolar tuzatildi, skeletonlar, menyu, animatsiyani kamaytirish |
| F8 Testlar | ✅ | 63 ta unit va 46 ta e2e (Chrome) — barchasi o‘tdi. Lighthouse o‘lchanmadi |
| F9 Hujjatlar | ✅ | `docs/*`, FINAL_REPORT |
| F10 Git va deploy | 🟡 | Lokal commitlar bor. **Push qilinmagan va Vercel'ga joylanmagan** — foydalanuvchining alohida ruxsati kerak |

## Ishlatilgan buyruqlar

```bash
npm install
npm run lint
npm run typecheck
npm test
npm run build
npx playwright test
node scripts/make-demo-qr.mjs
```

## To‘siqlar va ochiq savollar

- **Trek va rasmiy vazifa.** Ro‘yxatdan o‘tgan trek va uning rasmiy vazifasi tasdiqlanmagan.
- **Muddat.** Shaklda «30-noyabr 00:00» yozuvi bilan «23:59» o‘rtasida ziddiyat bor.
- **Jamoa soni.** 3 va 3–5 talaba degan qoidalar bir-biriga zid.
- **Repozitoriy private.** Hakamlar ko‘rishi uchun topshirishdan oldin public qilish yoki tashkilotchini collaborator sifatida qo‘shish kerak.
- **Jamoa ma’lumotlari.** Jamoa a’zolari, OTM va aloqa kanali saytda «kiritilishi kerak» deb turibdi.

## Keyingi qadamlar (ustuvorlik bo‘yicha)

1. Foydalanuvchi ruxsat bersa: `git push`, so‘ng Vercel'ga deploy va inkognitoda tekshirish.
2. 3 ta haqiqiy intervyu ([INTERVIEW_QUESTIONS.md](INTERVIEW_QUESTIONS.md)).
3. Kanvas va MVP pasportini haqiqiy ma’lumot bilan to‘ldirish.
4. Video yozish.
5. `/manbalar` dagi manbalarni jamoa a’zosi ochib o‘qiydi va «ko‘rib chiqilgan» deb belgilaydi.
