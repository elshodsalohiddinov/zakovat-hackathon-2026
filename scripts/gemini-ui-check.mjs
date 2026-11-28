// AI UI oqimlarini haqiqiy Chrome'da tekshirish (dev server, haqiqiy Gemini, NAMUNA ma'lumot).
// Ishlatish: node scripts/gemini-ui-check.mjs http://localhost:3001
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";

const BASE = process.argv[2] ?? "http://localhost:3001";
const DIR = "docs/evidence/gemini";
mkdirSync(DIR, { recursive: true });
const report = [];
const ok = (name, pass, extra = "") => {
  report.push({ name, pass, extra });
  console.log(`${pass ? "PASS" : "FAIL"} ${name}${extra ? ` — ${extra}` : ""}`);
};

const browser = await chromium.launch({ channel: "chrome" });
for (const vp of [
  { w: 1440, h: 900, tag: "desktop" },
  { w: 375, h: 812, tag: "mobile" },
]) {
  const ctx = await browser.newContext({ viewport: { width: vp.w, height: vp.h }, locale: "uz-UZ" });
  const page = await ctx.newPage();
  const aiRequests = [];
  const errors = [];
  page.on("request", (r) => r.url().includes("/api/ai/") && r.method() === "POST" && aiRequests.push(r.url()));
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));

  // ---------- Xabar ----------
  await page.goto(`${BASE}/tekshiruv?tab=xabar`);
  await page.getByTestId("msg-demo").selectOption({ index: 1 });
  await page.getByTestId("msg-check").click();
  await page.getByTestId("result").waitFor();
  await page.getByTestId("ai-message-toggle").click();
  await page.getByTestId("ai-masked-text").waitFor();
  ok(`[${vp.tag}] xabar: rozilisiz tugma o'chiq`, await page.getByTestId("ai-message-run").isDisabled());
  ok(`[${vp.tag}] xabar: rozilikkacha /api/ai so'rovi 0 ta`, aiRequests.length === 0, `${aiRequests.length}`);
  if (vp.tag === "desktop") {
    await page.getByTestId("ai-consent").first().check();
    const run = page.getByTestId("ai-message-run");
    await run.click();
    await run.click({ force: true, trial: false }).catch(() => {});
    await page.getByTestId("ai-message-result").or(page.getByTestId("ai-error")).first().waitFor({ timeout: 60_000 });
    const got = await page.getByTestId("ai-message-result").count();
    ok(`[${vp.tag}] xabar: AI natijasi chiqdi`, got === 1, got ? `${await page.getByTestId("ai-flag").count()} ta belgi` : await page.getByTestId("ai-error").innerText());
    ok(`[${vp.tag}] xabar: ikki marta bosish = 1 so'rov`, aiRequests.filter((u) => u.endsWith("/message")).length === 1, `${aiRequests.length}`);
    ok(`[${vp.tag}] xabar: «AI taxmini» belgisi bor`, (await page.getByTestId("ai-badge").count()) > 0);
    await page.getByTestId("ai-message").screenshot({ path: `${DIR}/ai-xabar-${vp.tag}.png` });
  }

  // ---------- Chek ----------
  await page.goto(`${BASE}/tekshiruv?tab=chek`);
  await page.getByTestId("receipt-file").setInputFiles(`${DIR}/namuna-chek.png`);
  await page.getByTestId("ai-receipt-toggle").click();
  await page.getByTestId("redactor-canvas").waitFor();
  await page.waitForTimeout(600); // rasm dekod bo'lib, canvas o'lchami o'rnatilsin
  await page.getByTestId("redactor-canvas").scrollIntoViewIfNeeded();
  const canvasBox = await page.getByTestId("redactor-canvas").boundingBox();
  ok(`[${vp.tag}] chek: maskalash maydoni ≤ 240px balandlik`, canvasBox && canvasBox.height <= 241, `${Math.round(canvasBox?.height ?? 0)}px`);
  ok(`[${vp.tag}] chek: maska yo'q + tasdiqsiz → tugma o'chiq`, await page.getByTestId("ai-receipt-run").isDisabled());
  // Barmoq/sichqoncha bilan bitta joyni yopish
  if (canvasBox) {
    await page.mouse.move(canvasBox.x + canvasBox.width * 0.1, canvasBox.y + canvasBox.height * 0.72);
    await page.mouse.down();
    await page.mouse.move(canvasBox.x + canvasBox.width * 0.9, canvasBox.y + canvasBox.height * 0.8, { steps: 4 });
    await page.mouse.up();
  }
  await page.getByText("1 ta joy yopildi").waitFor();
  ok(`[${vp.tag}] chek: maska chizildi`, true);
  await page.getByTestId("ai-receipt-preview").waitFor();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  ok(`[${vp.tag}] chek: gorizontal siljish yo'q`, overflow <= 1, `${overflow}px`);
  if (vp.tag === "desktop") {
    await page.getByTestId("ai-receipt").getByTestId("ai-consent").check();
    await page.getByTestId("ai-receipt-run").click();
    await page.getByTestId("ai-receipt-result").or(page.getByTestId("ai-error")).first().waitFor({ timeout: 60_000 });
    const got = await page.getByTestId("ai-receipt-result").count();
    ok(`[${vp.tag}] chek: AI o'qidi`, got === 1, got ? await page.getByTestId("ai-field-amount").innerText() : await page.getByTestId("ai-error").innerText());
    if (got) {
      await page.getByTestId("ai-receipt-apply").click();
      ok(`[${vp.tag}] chek: maydonlarga qo'yildi`, (await page.getByTestId("receipt-amount").inputValue()) === "250000", await page.getByTestId("receipt-amount").inputValue());
      await page.getByTestId("ai-receipt").screenshot({ path: `${DIR}/ai-chek-${vp.tag}.png` });
      await page.getByTestId("receipt-next").click();
      await page.getByTestId("bank-seen-yes").click();
      await page.getByTestId("bank-amount").fill("150000");
      await page.getByTestId("receipt-compare").click();
      const note = await page.getByTestId("compare-note").first().innerText();
      ok(`[${vp.tag}] chek: AI maydonlari bilan solishtirish → farq`, note.includes("100 000"), note);
    }
  } else {
    await page.screenshot({ path: `${DIR}/ai-chek-maska-${vp.tag}.png`, fullPage: false });
  }

  // ---------- Havola ----------
  if (vp.tag === "desktop") {
    await page.goto(`${BASE}/tekshiruv?tab=havola`);
    await page.getByTestId("url-input").fill("https://user:pw@bank-uz.example.com/kirish?token=ABC123&id=7");
    await page.getByTestId("url-check").click();
    await page.getByTestId("ai-url-toggle").click();
    const clean = await page.getByTestId("ai-clean-url").innerText();
    ok(`[${vp.tag}] havola: token va login tozalandi`, !clean.includes("ABC123") && !clean.includes("pw@"), clean);
  }

  ok(`[${vp.tag}] konsolda xato yo'q`, errors.length === 0, errors.slice(0, 2).join(" | "));
  await ctx.close();
}
await browser.close();
writeFileSync(`${DIR}/ui-check.json`, JSON.stringify({ at: new Date().toISOString(), base: BASE, report }, null, 2));
const failed = report.filter((r) => !r.pass).length;
console.log(`\n${report.length - failed}/${report.length} PASS`);
