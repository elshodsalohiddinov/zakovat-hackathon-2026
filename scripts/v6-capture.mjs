// Before/after skrinshotlar: bir xil viewport va bir xil NAMUNA ma'lumot bilan.
//   node scripts/v6-capture.mjs <baseURL> <outDir>
// Har kadr alohida, xato bo'lsa qolganlari davom etadi. Natija: <outDir>/*.png + heights.json
import { chromium } from "playwright";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

const [, , BASE = "http://localhost:3210", OUT = "docs/evidence/v6/after"] = process.argv;
const FIX = path.resolve("tests/fixtures/generated");
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ channel: "chrome" });
const heights = {};
const errors = [];

async function ctxFor(width, theme) {
  const ctx = await browser.newContext({ viewport: { width, height: width < 600 ? 812 : 900 }, colorScheme: theme === "dark" ? "dark" : "light" });
  if (theme === "dark") await ctx.addInitScript(() => localStorage.setItem("dalilbox:theme", "dark"));
  return ctx;
}

async function shot(name, width, theme, fn) {
  const ctx = await ctxFor(width, theme);
  const page = await ctx.newPage();
  try {
    await fn(page);
    await page.waitForTimeout(400);
    const full = width < 600;
    heights[name] = await page.evaluate(() => document.documentElement.scrollHeight);
    await page.screenshot({ path: path.join(OUT, `${name}.png`), fullPage: full });
  } catch (e) {
    errors.push(`${name}: ${e.message.split("\n")[0]}`);
  } finally {
    await ctx.close();
  }
}

const go = (route) => async (page) => {
  await page.goto(BASE + route, { waitUntil: "networkidle" });
};

async function demoCase(page) {
  await page.goto(BASE + "/holatlar/mahsulot-kelmadi", { waitUntil: "networkidle" });
  await page.locator('[data-testid="scenario-demo"]').click();
  await page.locator('[data-testid="scenario-submit"]').click();
  await page.locator('[data-testid="scenario-save"]').click();
  await page.waitForURL(/\/dalillar\/case_/);
  return page.url().split("/dalillar/")[1].split("?")[0];
}

for (const w of [375, 1440]) {
  await shot(`home-${w}`, w, "light", go("/"));
  await shot(`home-${w}-dark`, w, "dark", go("/"));
  await shot(`holatlar-${w}`, w, "light", go("/holatlar"));
  await shot(`holat-detail-${w}`, w, "light", go("/holatlar/mahsulot-kelmadi"));
  await shot(`tekshiruv-chek-upload-${w}`, w, "light", async (page) => {
    await page.goto(BASE + "/tekshiruv?tab=chek", { waitUntil: "networkidle" });
    await page.locator('[data-testid="receipt-file"]').setInputFiles(path.join(FIX, "namuna-landshaft-4032x3024.jpg"));
    await page.locator("main img").first().waitFor({ state: "visible" });
  });
  await shot(`tekshiruv-xabar-natija-${w}`, w, "light", async (page) => {
    await page.goto(BASE + "/tekshiruv?tab=xabar", { waitUntil: "networkidle" });
    await page.locator('[data-testid="msg-demo"]').selectOption({ index: 1 });
    await page.locator('[data-testid="msg-check"]').click();
    await page.locator('[data-testid="result"]').scrollIntoViewIfNeeded();
  });
  await shot(`tekshiruv-qr-${w}`, w, "light", async (page) => {
    await page.goto(BASE + "/tekshiruv?tab=havola", { waitUntil: "networkidle" });
    await page.locator('[data-testid="mode-qr"]').click();
    await page.locator('[data-testid="qr-file"]').setInputFiles(path.join(FIX, "qr-example.png"));
    await page.locator('[data-testid="result"]').waitFor({ state: "visible" });
  });
  await shot(`ish-dalillar-3rasm-${w}`, w, "light", async (page) => {
    const id = await demoCase(page);
    await page.goto(`${BASE}/dalillar/${id}?tab=dalillar`, { waitUntil: "networkidle" });
    await page.locator('[data-testid="evidence-file"]').setInputFiles([path.join(FIX, "namuna-landshaft-4032x3024.jpg"), path.join(FIX, "namuna-portret-3024x4032.jpg"), path.join(FIX, "namuna-uzun-chek-1080x4200.png")]);
    await page.locator('[data-testid="evidence-item"]').nth(2).waitFor({ state: "visible", timeout: 30000 });
  });
  await shot(`murojaat-${w}`, w, "light", async (page) => {
    const id = await demoCase(page);
    await page.goto(`${BASE}/murojaat?case=${id}`, { waitUntil: "networkidle" });
  });
  await shot(`admin-${w}`, w, "light", go("/admin"));
  await shot(`admin-${w}-dark`, w, "dark", go("/admin"));
  await shot(`admin-qoidalar-${w}`, w, "light", go("/admin/qoidalar"));
}
await shot(`holatlar-1440-dark`, 1440, "dark", go("/holatlar"));

await browser.close();
writeFileSync(path.join(OUT, "heights.json"), JSON.stringify({ base: BASE, at: new Date().toISOString(), heights, errors }, null, 2));
console.log(JSON.stringify({ heights, errors }, null, 1));
