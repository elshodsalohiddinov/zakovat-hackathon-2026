# UX ko'rib chiqish (V4 → V6)

Asosiy shikoyat — «xunuk, keng, qotadi». Uni uchta o'lchanadigan muammoga ajratdik:
1. sahifalar haddan tashqari uzun (zichlik past);
2. katta rasm sahifani cho'zadi;
3. yuklanishda sahifa sakraydi (CLS).

| Mavzu | Oldin | Keyin | Dalil |
|---|---|---|---|
| Bosh sahifa (mobil) | 5941 px, 10 ta to'liq karta, takroriy CTA | 4132 px (−30%): hero + 3 CTA, tezkor panel, 2/3/5 ustunli plitkalar | `after/home-375.png` |
| Header | 3 ta ikonkali rang tugmasi, katta CTA | Bitta «UZ» menyusi, ikonkali nav, «Dalillarim» | e2e M01–M03 |
| Holatlar (mobil) | 4 ta filtr ≈ 330 px | Qidiruv + «Filtrlar» paneli + chiplar; 4557 → 2933 px | e2e V07 |
| Chek tekshiruvi | 3 ta karta ketma-ket, ogohlantirish 2 marta, natija pastda | 2 bosqich + jadval, natija o'ng ustunda, ogohlantirish 1 marta | e2e V04 |
| Fayl preview | 729×288 px | 86×86 thumbnail + lightbox | e2e V01 |
| Xabar natijasi | Har belgi to'liq ochiq, 4090 px | Yig'iladigan belgilar, 3 tadan keyin «Yana», 2881 px | `after/tekshiruv-xabar-natija-375.png` |
| Ish sahifasi | Uzun header, katta preview kartalar | «Amallar» menyusi, 4 ko'rsatkich, grid; 3712 → 2077 px | e2e V02 |
| Murojaat | Tahrir va ko'rinish ketma-ket | Muharrir + A4 ko'rinish yonma-yon | e2e V06 |
| Admin | Uzun banner, bo'sh katta grafik | 1 qatorli banner, ixcham bo'sh holat, yig'iladigan reja | `after/admin-1440.png` |
| AI | — | Yig'iladigan, ixtiyoriy bo'lim: preview → rozilik → natija («AI taxmini» belgisi) | `docs/evidence/gemini/*.png` |

**Halollik moslashuvlari (maketdan farqi):**
- «DalilBox AI» o'rniga «DalilBox»;
- «Kirish» o'rniga «Dalillarim» (login yo'q);
- ruscha interfeys «tayyorlanmoqda» deb o'chirilgan;
- chekdagi yashil «✓» o'rniga lupa.

**Qolgan UX qarzlari:**
- admin qoidalar sahifasi mobil'da uzun;
- 200% zoom avtomatik tekshirilmagan;
- ruscha interfeys yo'q.
