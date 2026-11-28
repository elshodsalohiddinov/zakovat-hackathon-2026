# PDF QA (V4 nomi)

To'liq jadval: **[V6_UPLOAD_PDF_TESTS.md](V6_UPLOAD_PDF_TESTS.md)** § 2.

| Talab | Holat |
|---|---|
| A4, 20 mm hoshiya, sahifa raqami | PASS (e2e T12–T13) |
| O'zbek lotin va kirill matni PDF'da to'g'ri (DejaVu Sans) | PASS (pdf.js bilan matn ajratish) |
| Ko'p sahifa | PASS |
| NAMUNA suv belgisi | PASS |
| `DalilBox_Murojaat_YYYY-MM-DD.pdf` | PASS |
| Rasm ilovalari sahifaga sig'adi, kesilmaydi va cho'zilmaydi | PASS (e2e V06, unit `fitInto`) |
| PDF avtomatik yuborilmaydi | PASS (bunday kod yo'q) |
| AI qoralamasidan PDF (dev, haqiqiy Gemini) | PASS (`docs/evidence/gemini/ai-qoralama.pdf`) |
| Sahifa PNG renderlari (pdf.js, Chrome) | PASS — `docs/evidence/v6/pdf/render/` (ko'z bilan tekshirildi) |
