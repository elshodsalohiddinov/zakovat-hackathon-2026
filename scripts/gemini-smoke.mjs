// Haqiqiy Gemini smoke-testi: lokal dev server orqali, faqat NAMUNA (to'qilgan) ma'lumot bilan.
// Kalit bu skriptga umuman kerak emas — so'rov serverga ketadi, kalit serverda qoladi.
// Ishlatish: node scripts/gemini-smoke.mjs http://localhost:3001 [natija.json]
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";

const BASE = process.argv[2] ?? "http://localhost:3001";
const OUT = process.argv[3] ?? "docs/evidence/gemini/smoke.json";
const H = { "Content-Type": "application/json", Origin: BASE };
const results = [];

async function call(name, path, body, method = "POST", expectStatus = 200) {
  const t = Date.now();
  const res = await fetch(`${BASE}${path}`, { method, headers: H, body: method === "POST" ? JSON.stringify(body) : undefined });
  const json = await res.json().catch(() => ({}));
  const row = { name, path, expectStatus, pass: res.status === expectStatus, status: res.status, ms: Date.now() - t, ok: json.ok ?? res.ok, code: json.code ?? null, model: json.meta?.model ?? json.model ?? null, notices: json.notices ?? [], data: json.data ?? (json.ok === undefined ? json : null) };
  results.push(row);
  console.log(`${row.pass ? "PASS" : "FAIL"} ${name}: HTTP ${row.status} ${row.ms} ms${row.code ? ` code=${row.code}` : ""}`);
  return row;
}

async function receiptPng() {
  const browser = await chromium.launch({ channel: "chrome" });
  const page = await browser.newPage({ viewport: { width: 420, height: 620 } });
  await page.setContent(`<body style="margin:0;font-family:Arial;background:#fff">
    <div style="margin:20px;padding:20px;border:2px dashed #999;border-radius:12px">
      <h2 style="margin:0;text-align:center">NAMUNA TO'LOV CHEKI</h2>
      <p style="text-align:center;color:#666;margin:4px 0 16px">(haqiqiy emas, sinov uchun)</p>
      <p style="font-size:30px;font-weight:bold;text-align:center;margin:8px 0">250 000 so'm</p>
      <p style="text-align:center;color:green;font-weight:bold">Muvaffaqiyatli</p>
      <table style="width:100%;font-size:16px;margin-top:16px">
        <tr><td>Sana:</td><td style="text-align:right">20.11.2026 14:05</td></tr>
        <tr><td>Tranzaksiya:</td><td style="text-align:right">TX-0001</td></tr>
        <tr><td>Qabul qiluvchi:</td><td style="text-align:right">Onlayn do'kon (misol)</td></tr>
        <tr><td>Karta:</td><td style="text-align:right"><span style="background:#000;color:#000">0000 0000 0000 0000</span></td></tr>
        <tr><td>Xizmat:</td><td style="text-align:right">NamunaPay</td></tr>
      </table>
    </div></body>`);
  const buf = await page.screenshot({ type: "png" });
  await browser.close();
  mkdirSync("docs/evidence/gemini", { recursive: true });
  writeFileSync("docs/evidence/gemini/namuna-chek.png", buf);
  return buf.toString("base64");
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

await call("status", "/api/ai/status", null, "GET");
await call("health (haqiqiy kichik so'rov)", "/api/ai/health", {});
await call("xabar: uz-lotin shubhali", "/api/ai/message", { consent: true, platform: "SMS", text: "Hurmatli mijoz! Kartangiz bloklandi. Blokdan chiqarish uchun SMS kodni shu raqamga ayting: +998 90 000 00 00. Shoshiling, 10 daqiqa qoldi!" });
await call("xabar: kirill/rus shubhali", "/api/ai/message", { consent: true, platform: "Telegram", text: "Ассалому алайкум! Сиз ютиб олдингиз. Совғани олиш учун олдиндан 50 000 сўм тўланг ва карта рақамингизни юборинг." });
await call("xabar: neytral", "/api/ai/message", { consent: true, platform: "Telegram", text: "Salom, buyurtmangiz ertaga soat 14:00 da yetkaziladi. Savollar bo'lsa yozing." });
await call("havola izohi", "/api/ai/url", { consent: true, url: "http://192.0.2.10/tolov?namuna=1", localFindings: ["Domen o‘rniga IP-manzil", "HTTPS yo‘q"] });
const img = await receiptPng();
await call("chek: NAMUNA rasm (multimodal)", "/api/ai/receipt", { consent: true, mime: "image/png", imageBase64: img, redacted: true });
await call("murojaat qoralamasi", "/api/ai/draft", {
  consent: true,
  type: "refund",
  recipientKind: "[QABUL_QILUVCHI]",
  facts: "Onlayn do'kondan telefon g'ilofi buyurtma qilindi va to'landi, va'da qilingan sanada kelmadi. Sotuvchi [SOTUVCHI] javob bermayapti.",
  timeline: "10.11.2026 — Buyurtma berildi va to'landi\n15.11.2026 — Va'da qilingan yetkazish sanasi",
  amount: "85 000 UZS",
  evidence: "1. rasm (10.11.2026)\n2. rasm (16.11.2026)",
  request: "To'langan 85 000 so'mni qaytarishingizni so'rayman.",
});
await wait(500);
await call("rozilik yo'q (rad etilishi kerak)", "/api/ai/message", { consent: false, platform: "SMS", text: "SMS kodni ayting" }, "POST", 400);

mkdirSync("docs/evidence/gemini", { recursive: true });
writeFileSync(OUT, JSON.stringify({ at: new Date().toISOString(), base: BASE, results }, null, 2));
console.log(`\nNatija: ${OUT}`);
