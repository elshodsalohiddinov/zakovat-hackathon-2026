// DalilBox tezlik o'lchovi (laboratoriya sharoiti). Foydalanish:
//   node scripts/v6-perf.mjs <baseURL> <label> [outFile]
// O'lchanadi: LCP, CLS, INP-proksi (Event Timing max), long task (>50ms), JS hajmi,
// va real amallar: katta rasm yuklash, tab almashtirish, uzun xabar tahlili, PDF eksport.
import { chromium } from "playwright";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

const [, , BASE = "http://localhost:3210", LABEL = "prod", OUT = `docs/evidence/v6/perf-${LABEL}.json`] = process.argv;
const FIX = path.resolve("tests/fixtures/generated");
const ROUTES = ["/", "/tekshiruv", "/holatlar", "/holatlar/mahsulot-kelmadi", "/dalillar", "/murojaat", "/admin", "/admin/qoidalar"];

const INIT = () => {
  const w = window;
  w.__perf = { lcp: 0, cls: 0, longTasks: [], events: [] };
  try {
    new PerformanceObserver((l) => l.getEntries().forEach((e) => (w.__perf.lcp = e.startTime))).observe({ type: "largest-contentful-paint", buffered: true });
    new PerformanceObserver((l) => l.getEntries().forEach((e) => !e.hadRecentInput && (w.__perf.cls += e.value))).observe({ type: "layout-shift", buffered: true });
    new PerformanceObserver((l) => l.getEntries().forEach((e) => w.__perf.longTasks.push(Math.round(e.duration)))).observe({ type: "longtask", buffered: true });
    new PerformanceObserver((l) => l.getEntries().forEach((e) => w.__perf.events.push(Math.round(e.duration)))).observe({ type: "event", buffered: true, durationThreshold: 16 });
  } catch {}
};

const sum = (a) => a.reduce((x, y) => x + y, 0);
const readPerf = (page) => page.evaluate(() => JSON.parse(JSON.stringify(window.__perf)));
const resetTasks = (page) => page.evaluate(() => { window.__perf.longTasks = []; window.__perf.events = []; });

const browser = await chromium.launch({ channel: "chrome" });
const result = { label: LABEL, base: BASE, at: new Date().toISOString(), chrome: browser.version(), routes: [], actions: {} };

async function newPage(viewport = { width: 1440, height: 900 }) {
  const ctx = await browser.newContext({ viewport, acceptDownloads: true });
  await ctx.addInitScript(INIT);
  const page = await ctx.newPage();
  const js = { bytes: 0, files: 0 };
  page.on("response", async (r) => {
    if (r.request().resourceType() !== "script") return;
    try {
      js.bytes += (await r.body()).length;
      js.files += 1;
    } catch {}
  });
  return { ctx, page, js };
}

// 1) Sahifalar: sovuq (birinchi) va iliq (ikkinchi) ochilish
for (const route of ROUTES) {
  for (const pass of ["sovuq", "iliq"]) {
    const { ctx, page, js } = await newPage({ width: 390, height: 844 });
    const t0 = Date.now();
    await page.goto(BASE + route, { waitUntil: "load", timeout: 120_000 });
    const loadMs = Date.now() - t0;
    await page.waitForLoadState("networkidle").catch(() => {});
    await page.waitForTimeout(500);
    const p = await readPerf(page);
    result.routes.push({ route, pass, loadMs, lcp: Math.round(p.lcp), cls: +p.cls.toFixed(3), longTaskCount: p.longTasks.length, longTaskTotal: sum(p.longTasks), longTaskMax: Math.max(0, ...p.longTasks), jsKB: Math.round(js.bytes / 1024), jsFiles: js.files });
    await ctx.close();
  }
}

// 2) Katta rasm yuklash (chek tabi)
{
  const { ctx, page } = await newPage();
  await page.goto(BASE + "/tekshiruv?tab=chek", { waitUntil: "networkidle" });
  await resetTasks(page);
  const input = page.locator('input[type="file"]').first();
  const t0 = Date.now();
  await input.setInputFiles(path.join(FIX, "namuna-landshaft-4032x3024.jpg"));
  const img = page.locator("main img").first();
  await img.waitFor({ state: "visible", timeout: 30_000 });
  await page.waitForFunction(() => [...document.querySelectorAll("main img")].every((i) => i.complete && i.naturalWidth > 0), null, { timeout: 30_000 });
  const ms = Date.now() - t0;
  const box = await img.boundingBox();
  const p = await readPerf(page);
  result.actions.upload6MB = { ms, previewBox: box && { w: Math.round(box.width), h: Math.round(box.height) }, longTaskTotal: sum(p.longTasks), longTaskMax: Math.max(0, ...p.longTasks), maxEvent: Math.max(0, ...p.events) };
  await ctx.close();
}

// 3) Tab almashtirish (har biri 3 martadan)
{
  const { ctx, page } = await newPage();
  await page.goto(BASE + "/tekshiruv?tab=chek", { waitUntil: "networkidle" });
  await resetTasks(page);
  const times = [];
  for (let i = 0; i < 3; i++) {
    for (const t of ["havola", "xabar", "chek"]) {
      const t0 = Date.now();
      await page.locator(`[data-testid="tab-${t}"]`).click();
      await page.locator(`#panel-${t}`).waitFor({ state: "visible" });
      times.push(Date.now() - t0);
    }
  }
  const p = await readPerf(page);
  result.actions.tabSwitch = { avgMs: Math.round(sum(times) / times.length), maxMs: Math.max(...times), longTaskTotal: sum(p.longTasks), maxEvent: Math.max(0, ...p.events) };
  await ctx.close();
}

// 4) 5000 belgili xabar tahlili
{
  const { ctx, page } = await newPage();
  await page.goto(BASE + "/tekshiruv?tab=xabar", { waitUntil: "networkidle" });
  const text = ("Assalomu alaykum, bank xodimiman. SMS kodni ayting, zudlik bilan! https://bit.ly/x ").repeat(70).slice(0, 5000);
  await resetTasks(page);
  const ta = page.locator("textarea").first();
  const t0 = Date.now();
  await ta.fill(text);
  const fillMs = Date.now() - t0;
  const btn = page.getByRole("button", { name: /tekshirish/i }).first();
  const t1 = Date.now();
  await btn.click();
  await page.locator('[data-testid="result"]').waitFor({ state: "visible" });
  const analyzeMs = Date.now() - t1;
  const p = await readPerf(page);
  result.actions.longMessage = { fillMs, analyzeMs, longTaskTotal: sum(p.longTasks), maxEvent: Math.max(0, ...p.events) };
  await ctx.close();
}

// 5) PDF eksport (namuna ish bilan)
{
  const { ctx, page } = await newPage();
  await page.goto(BASE + "/holatlar/mahsulot-kelmadi", { waitUntil: "networkidle" });
  await page.locator('[data-testid="scenario-demo"]').click();
  await page.locator('[data-testid="scenario-submit"]').click();
  await page.locator('[data-testid="scenario-save"]').click();
  await page.waitForURL(/\/dalillar\/case_/);
  const id = page.url().split("/dalillar/")[1];
  await page.goto(`${BASE}/murojaat?case=${id}`, { waitUntil: "networkidle" });
  await page.locator('[data-testid="complaint-next"]').click();
  await page.locator('[data-testid="complaint-recipient"]').fill("Namuna do'kon");
  await page.locator('[data-testid="complaint-sender"]').fill("Namuna foydalanuvchi");
  await page.locator('[data-testid="complaint-request"]').fill("Pulni qaytaring.");
  await page.locator('[data-testid="complaint-next"]').click();
  await page.locator('[data-testid="complaint-generate"]').click();
  await page.locator('[data-testid="complaint-next"]').click();
  await page.locator('[data-testid="complaint-approve"]').check();
  await resetTasks(page);
  const t0 = Date.now();
  const [dl] = await Promise.all([page.waitForEvent("download", { timeout: 60_000 }), page.locator('[data-testid="complaint-pdf"]').click()]);
  const ms = Date.now() - t0;
  const p = await readPerf(page);
  result.actions.pdfExport = { ms, file: dl.suggestedFilename(), longTaskTotal: sum(p.longTasks), longTaskMax: Math.max(0, ...p.longTasks) };
  await ctx.close();
}

await browser.close();
mkdirSync(path.dirname(OUT), { recursive: true });
writeFileSync(OUT, JSON.stringify(result, null, 2));
console.log(JSON.stringify(result, null, 1).slice(0, 6000));
