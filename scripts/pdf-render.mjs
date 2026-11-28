// PDF'ni pdf.js orqali brauzer ichida haqiqatan chizib (render), har sahifani PNG qiladi.
// Ishlatish: node scripts/pdf-render.mjs <fayl.pdf> <chiqish-papka>
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { chromium } from "@playwright/test";

const [file, outDir] = process.argv.slice(2);
mkdirSync(outDir, { recursive: true });
const pdfjs = readFileSync("node_modules/pdfjs-dist/legacy/build/pdf.min.mjs", "utf8");
const worker = readFileSync("node_modules/pdfjs-dist/legacy/build/pdf.worker.min.mjs", "utf8");
const data = readFileSync(file).toString("base64");

const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({ viewport: { width: 900, height: 1200 } });
await page.route("https://render.local/**", (route) => {
  const u = route.request().url();
  if (u.endsWith("/pdf.mjs")) return route.fulfill({ body: pdfjs, contentType: "text/javascript" });
  if (u.endsWith("/worker.mjs")) return route.fulfill({ body: worker, contentType: "text/javascript" });
  return route.fulfill({ body: "<!doctype html><body style='margin:0;background:#888'></body>", contentType: "text/html" });
});
await page.goto("https://render.local/index.html");
const pages = await page.evaluate(async (b64) => {
  const pdfjsLib = await import("https://render.local/pdf.mjs");
  pdfjsLib.GlobalWorkerOptions.workerSrc = "https://render.local/worker.mjs";
  const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
  const doc = await pdfjsLib.getDocument({ data: bytes }).promise;
  const out = [];
  for (let i = 1; i <= doc.numPages; i += 1) {
    const pg = await doc.getPage(i);
    const vp = pg.getViewport({ scale: 1.2 });
    const c = document.createElement("canvas");
    c.width = vp.width;
    c.height = vp.height;
    await pg.render({ canvasContext: c.getContext("2d"), viewport: vp }).promise;
    out.push({ w: Math.round(vp.width), h: Math.round(vp.height), png: c.toDataURL("image/png").split(",")[1] });
  }
  return out;
}, data);
const base = path.basename(file, ".pdf");
pages.forEach((p, i) => writeFileSync(path.join(outDir, `${base}-sahifa-${i + 1}.png`), Buffer.from(p.png, "base64")));
console.log(`${base}: ${pages.length} sahifa chizildi (${pages[0]?.w}×${pages[0]?.h}) → ${outDir}`);
await browser.close();
