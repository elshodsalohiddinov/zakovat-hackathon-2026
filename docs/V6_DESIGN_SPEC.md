# V6 dizayn spetsifikatsiyasi (amalga oshirilgan holat)

Manbalar: `docs/v6-brief/DalilBox_V6_MASTER_PROMPT_UZ.txt` va foydalanuvchi 28.11.2026 da yuborgan bosh sahifa maketi. Maket halollik moslashuvlari bilan olindi (`docs/V6_PROGRESS_LOG.md`).

## 1. Tokenlar (`app/globals.css`, Tailwind 4 `@theme`)

| Token | Yorug‘ | Qorong‘i |
|---|---|---|
| primary / hover | `#7150f4` / `#5a3be0` | primary-soft matn uchun |
| navy (header, hero) | `#111632` | — |
| bg / surface | `#f6f7fb` / `#fff` | `#0d1324` / `#151d33` |
| ink / muted | `#10162d` / `#5f6b85` | `#f2f5ff` / `#a3adc6` |
| line | `#e6e9f2` | `#303b55` |
| warning (matn) | `#8f6112` | — |
| holat plitkalari | rose, violet, blue, sky, green, orange, amber (`--color-tile-*` + `-bg`) | qorong‘i variantlar |

- Rang rejimi: Tizim / Yorug‘ / Qorong‘i — bitta «UZ» menyusida. `<head>` skripti tanlovni JS'dan oldin qo'llaydi, shuning uchun miltillash yo'q.
- Chop etishda hujjat har doim yorug‘ rejimda chiqadi.

## 2. O'lchamlar va zichlik

| Element | Qoida |
|---|---|
| Teginish nishoni | ≥ 44px (`min-h-11`) |
| Fayl thumbnail (ro'yxat) | 88×88 px, `object-contain`. Grid'da balandlik 128 px (≤ 160). |
| Lightbox | Native `<dialog>`, rasm viewport'ga sig'adi, zoom 1–3×, Esc, fokus qaytadi |
| AI maskalash canvas | `max-h-[240px]`, `object-contain` |
| Tekshiruv markazi | Desktop: forma 7/12, natija/yordam 5/12 (sticky). Mobil: bitta ustun, natijaga avtomatik o'tish. |
| Murojaat | Desktop: muharrir + A4 ko'rinish (400–440px, nisbat 210:297, ichida aylantiriladi) |
| Admin sidebar | 236 px (yig'ilganda 72 px). LOCAL DEMO — bitta qator + «Batafsil». |
| Admin jadvallari | < 768px da karta ko'rinishi (DOM bitta, faqat CSS). |

## 3. Komponentlar

- **Header:** qorong'i `brand-bg`, ikonali nav (Bosh sahifa, Tekshiruv, Holatlar, Murojaat, Qo‘llanma), «UZ» menyusi, «Dalillarim». Mobil menyu: 2 ustunli, focus trap.
- **Hero:** «Onlayn xaridlaringizni **xavfsiz qiling**» (gradient), 3 ta pill CTA, original SVG illyustratsiya. Hero ustiga chiqqan 4 kartali tezkor panel.
- **Holat plitkalari:** `ScenarioTile` (rangli ikonka) + sarlavha. Bosh sahifada 2/3/5 ustun, katalogda kartalar.
- **Natija (`ResultView`):** sarlavha va xulosa → «Nima aniqlandi» (`details`, 3 tadan keyin «Yana N ta») → tafsilotlar → «Nima tekshirilmadi» → «Nima qilish kerak» → amallar.
- **Chek solishtiruvi:** stepper (1 chek → 2 bank → 3 natija) va jadval: Summa / Sana va vaqt / Tranzaksiya ID — Mos / Farq / Solishtirilmadi, farq summasi bilan.
- **AI bo'limi (`AiSection`):** yig'iladigan binafsha karta, holat qatori («model: …» yoki «hozir mavjud emas»), preview, rozilik, tugma, natija. Natijada «Gemini AI taxmini» belgisi turadi.
- **Tasdiqlash dialogi:** xavfli amallar uchun `requireText="O‘CHIRISH"`.

## 4. Matn qoidalari

- «Bank tasdig'i emas» xabari har tekshiruvda **bir marta** chiqadi (ixcham qator + «Batafsil»).
- «NAMUNA» faqat badge sifatida ko'rinadi; sarlavhalar va qiymatlar ichida yozilmaydi.
- Foiz, «100% xavfsiz» yoki «firibgar» degan hukm ishlatilmaydi.
