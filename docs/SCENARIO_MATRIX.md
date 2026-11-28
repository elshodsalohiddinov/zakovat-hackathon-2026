# 10 ta holat matritsasi

Barcha holatlar bitta umumiy ish modeli (`CaseRecord`) va bitta qoidalar dvigateliga ulangan.

| # | Slug | Kim uchun | Sahifadagi amal | Kiritiladigan ma’lumot | Natija | Saqlash | Test |
|---|---|---|---|---|---|---|---|
| 01 | `soxta-chek` | Sotuvchi | Chek solishtiruvi | Fayl, summa, vaqt, ID; bankda ko‘rilgan summa va vaqt | MATCH / MISMATCH / UNKNOWN va «bank tasdig‘i emas» ogohlantirishi | Ish va fayl | T03, T04, T08 |
| 02 | `soxta-dokon` | Xaridor | Forma va havola tahlili | URL, sotuvchi, aloqa, oldindan to‘lov sharti, narx, xabarlar | Havola belgilari va matn belgilari (sayt obro‘si tekshirilmaydi) | Ish | T08 |
| 03 | `mahsulot-kelmadi` | Xaridor | Forma | Mahsulot, sotuvchi, sanalar, summa, holat, bayon | Voqealar ketma-ketligi, o‘tgan muddat eslatmasi, dalillar ro‘yxati | Ish va voqealar | T08, T12 |
| 04 | `ijtimoiy-tarmoq` | Hamma | Forma | Platforma, xabar, nima so‘ralgan, akkaunt, sana | Matn belgilari | Ish | T08 |
| 05 | `soxta-bank-xabari` | Hamma | Forma | Xabar, kim deb tanishtirgan, nima so‘ralgan, berib qo‘yildimi | OTP, PIN, CVV va parol belgilari | Ish | T08 |
| 06 | `qr-kod` | Hamma | QR o‘qish | QR rasm | Ichidagi matn; havola bo‘lsa uning belgilari; havola ochilmaydi | Ish va fayl | T06, T08 |
| 07 | `kuryer-xabari` | Xaridor | Forma va havola tahlili | Xabar, xizmat nomi, havola, qo‘shimcha to‘lov, buyurtma kutilyaptimi | Matn va havola belgilari | Ish | T08 |
| 08 | `sifatsiz-mahsulot` | Xaridor | Forma | Sotuvchi, e’londa va amalda nima, farqlar, sanalar, summa | «E’londa / Amalda» ikki ustunli solishtiruv, voqealar | Ish | T08 |
| 09 | `refund-muammo` | Xaridor | Forma | Sotuvchi, xarid, so‘rov va va’da sanalari, to‘lov turi, summa, bayon | Voqealar ketma-ketligi, muddat eslatmasi | Ish | T08 |
| 10 | `soxta-taklif` | Hamma | Forma | Taklif matni, kimdan, nima so‘ralgan, summa, sana | «Kafolatlangan daromad», oldindan to‘lov kabi belgilar | Ish | T08, A10 |

## Har bir holat uchun tekshiriladigan shartlar (T08)

- Bo‘sh forma yuborilsa → «N ta maydonni to‘g‘rilang» chiqadi (noto‘g‘ri kiritish).
- «Namuna bilan to‘ldirish» bosilsa → natija → saqlash → `/dalillar/[id]` sahifasida «NAMUNA» sarlavhasi chiqadi (to‘g‘ri kiritish).
- Holat matnlari (sarlavha, tavsif, savollar, dalillar ro‘yxati, keyingi qadamlar) admin demoda tahrirlanadi.
- Forma maydonlari kodda belgilangan: `data/scenario-forms.ts`.
- Admin yangi holat qo‘shsa, u uchun umumiy forma ishlatiladi (A03).
