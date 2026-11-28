// NAMUNA sinov fayllarini yaratadi (sintetik, haqiqiy chek yoki shaxsiy ma'lumot emas).
// Natija: tests/fixtures/generated/*. Katta fayllar git'ga qo'shilmaydi.
import { chromium } from "playwright";
import { mkdirSync, writeFileSync, existsSync, readFileSync } from "node:fs";
import path from "node:path";
import QRCode from "qrcode";
import { PDFDocument, StandardFonts } from "pdf-lib";

const OUT = path.resolve("tests/fixtures/generated");
mkdirSync(OUT, { recursive: true });
const done = path.join(OUT, ".ok-v2");
if (existsSync(done) && !process.argv.includes("--force")) {
  console.log("fixtures: mavjud");
  process.exit(0);
}

const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage();
await page.setContent("<html><body></body></html>");

async function draw(name, w, h, type, quality, kind) {
  const b64 = await page.evaluate(
    async ({ w, h, type, quality, kind }) => {
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      const ctx = c.getContext("2d");
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, "#dfe6f5");
      g.addColorStop(1, "#b9a8f5");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      if (kind === "photo") {
        // Shovqin: haqiqiy fotosurat hajmiga yaqin fayl berish uchun
        const img = ctx.getImageData(0, 0, w, h);
        for (let i = 0; i < img.data.length; i += 4) {
          const n = (Math.random() - 0.5) * 70;
          img.data[i] += n;
          img.data[i + 1] += n;
          img.data[i + 2] += n;
        }
        ctx.putImageData(img, 0, 0);
      }
      if (kind === "receipt") {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(60, 60, w - 120, h - 120);
        ctx.fillStyle = "#18203d";
        ctx.font = "bold 64px sans-serif";
        ctx.fillText("NAMUNA CHEK", 120, 200);
        ctx.font = "40px sans-serif";
        for (let y = 320, i = 1; y < h - 200; y += 90, i++) ctx.fillText(`Qator ${i}: namuna ma'lumot`, 120, y);
        ctx.font = "bold 56px sans-serif";
        ctx.fillText("Summa: 250 000 UZS", 120, h - 260);
      }
      ctx.save();
      ctx.translate(w / 2, h / 2);
      ctx.rotate(-0.4);
      ctx.fillStyle = "rgba(194,65,85,0.55)";
      ctx.font = `bold ${Math.round(Math.min(w, h) / 6)}px sans-serif`;
      ctx.textAlign = "center";
      ctx.fillText("NAMUNA", 0, 0);
      ctx.restore();
      const blob = await new Promise((r) => c.toBlob(r, type, quality));
      const buf = new Uint8Array(await blob.arrayBuffer());
      let s = "";
      for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode(...buf.subarray(i, i + 0x8000));
      return btoa(s);
    },
    { w, h, type, quality, kind },
  );
  const buf = Buffer.from(b64, "base64");
  writeFileSync(path.join(OUT, name), buf);
  console.log(`${name}: ${(buf.length / 1024 / 1024).toFixed(2)} MB`);
  return buf;
}

const big = await draw("namuna-landshaft-4032x3024.jpg", 4032, 3024, "image/jpeg", 0.92, "photo");
await draw("namuna-portret-3024x4032.jpg", 3024, 4032, "image/jpeg", 0.85, "photo");
await draw("namuna-kvadrat-800.png", 800, 800, "image/png", undefined, "plain");
await draw("namuna-uzun-chek-1080x4200.png", 1080, 4200, "image/png", undefined, "receipt");
await draw("namuna-skrinshot-2500x1800.jpg", 2500, 1800, "image/jpeg", 0.9, "plain");
await draw("namuna-webp-1200x900.webp", 1200, 900, "image/webp", 0.9, "plain");
await browser.close();

writeFileSync(path.join(OUT, "namuna-buzilgan.jpg"), big.subarray(0, 4096));
writeFileSync(path.join(OUT, "namuna-soxta.png"), Buffer.from("bu aslida rasm emas, oddiy matn fayli (NAMUNA)"));
writeFileSync(path.join(OUT, "namuna.heic"), Buffer.concat([Buffer.from([0, 0, 0, 0x18]), Buffer.from("ftypheic"), Buffer.alloc(64)]));
writeFileSync(path.join(OUT, "qr-example.png"), await QRCode.toBuffer("https://example.com/", { width: 512, margin: 2 }));
writeFileSync(path.join(OUT, "qr-matn.png"), await QRCode.toBuffer("Stol raqami 12. Rahmat! (NAMUNA)", { width: 512, margin: 2 }));
writeFileSync(path.join(OUT, "qr-wifi.png"), await QRCode.toBuffer("WIFI:T:WPA;S:Namuna-Kafe;P:namuna123;;", { width: 512, margin: 2 }));
writeFileSync(path.join(OUT, "qr-tel.png"), await QRCode.toBuffer("tel:+998901234567", { width: 512, margin: 2 }));
const pdf = await PDFDocument.create();
const p = pdf.addPage([595, 842]);
p.drawText("NAMUNA hujjat (sinov uchun)", { x: 60, y: 760, size: 18, font: await pdf.embedFont(StandardFonts.Helvetica) });
writeFileSync(path.join(OUT, "namuna-hujjat.pdf"), await pdf.save());
writeFileSync(done, new Date().toISOString());
console.log("fixtures: tayyor ->", OUT);
