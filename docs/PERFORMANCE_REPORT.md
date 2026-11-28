# Performance report (V4 nomi)

To'liq va dolzarb hisobot: **[V6_PERFORMANCE_REPORT.md](V6_PERFORMANCE_REPORT.md)**.

Qisqacha (production build, Chrome, 390 px):

| Ko'rsatkich | Oldin | Keyin |
|---|---|---|
| `/tekshiruv` CLS | 0,297 | 0 |
| `/murojaat` CLS | 0,093 | 0,066 |
| 6 MB rasm preview | 729×288 px | 86×86 px |
| 6 MB rasm yuklashda long task | — (V6 davomida 1649 ms regressiya topildi) | 0 ms |
| Tab almashtirish | o'rtacha 96 ms | o'rtacha 98 ms (eng sekin hodisa 224 ms) |
| Barcha marshrutlar | — | CLS ≤ 0,1, LCP < 2,5 s |

Lighthouse **o'lchanmagan**. Har marshrut bir marta o'lchangan, shuning uchun natijalarda shovqin bor.
