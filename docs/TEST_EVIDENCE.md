# Test dalillari (28.11.2026)

Hamma raqamlar o'lchangan, taxmin emas.

| Buyruq | Natija | Dalil |
|---|---|---|
| `npm run lint` | 0 xato, 0 ogohlantirish | terminal |
| `npm run typecheck` | 0 xato | terminal |
| `npm test` (Vitest 5.1.2) | **113/113 PASS**, 5 fayl (`engine`, `misc`, `receipt`, `v6`, `ai`) | terminal |
| `npm run build` (Next 16.4.6) | OK, 24 sahifa + 6 ta `/api/ai/*` | terminal |
| `npx playwright test` (Chrome, `next start -p 3210`) | **57/57 PASS** | `docs/evidence/v6/e2e-final.log`, `docs/evidence/v6/e2e-results.json` |
| Gemini REAL smoke (dev) | 9 ta so'rov — barchasi kutilgan natija | `docs/evidence/gemini/smoke.json` |
| Gemini REAL UI (Chrome, dev) | 21/21 va 12/12 | `docs/evidence/gemini/ui-check.json`, `ui-check2.json` |
| Oldin/keyin skrinshotlar | 25 + 25 PNG, `heights.json` | `docs/evidence/v6/before/`, `docs/evidence/v6/after/` |
| Perf (prod) | oldin/keyin JSON | `docs/evidence/v6/{before,after}/perf-prod.json` |
| Namuna PDF'lar | 3 ta | `docs/evidence/v6/pdf/`, `docs/evidence/gemini/ai-qoralama.pdf` |

## Nega oldingi «63/63 unit + 46/46 e2e PASS» muammolarni ushlamagan?

`docs/REPAIR_AUDIT.md` § 2 da batafsil. Qisqa sabablar:
- Testlar faqat elementlar «bormi» va «matni to'g'rimi» ekanini tekshirgan; **o'lcham, zichlik va CLS** o'lchanmagan.
- Kichik test fayllari ishlatilgan (namuna QR 300 px); 6 MB va 12 Mpx rasmlar yo'q edi.
- Dev va production o'lchovlari ajratilmagan.
- Vizual ko'rib chiqish qisman bo'lgan.

## V6 da qo'shilgan o'lchovli tasdiqlar
- `thumb` balandligi ≤ 160 px (375 va 1440), lightbox ≤ viewport.
- CLS ≤ 0,1 (`/tekshiruv`, `/murojaat`, `/dalillar/yangi`, `/holatlar`).
- IndexedDB'da thumb mavjud va < 60 KB.
- PDF sahifalar soni va «Ilova N:» matni.
- Audit CSV: BOM va sarlavha.
- AI: rozilikka qadar POST 0 ta; begona origin 403; production'da 503; status javobida kalit yo'q.
