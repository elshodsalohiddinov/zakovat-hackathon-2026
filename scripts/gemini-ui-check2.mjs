// Murojaat AI qoralamasi + admin Gemini ulanish sinovi (haqiqiy Chrome, haqiqiy API, NAMUNA ish).
// Ishlatish: node scripts/gemini-ui-check2.mjs http://localhost:3001
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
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
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: "uz-UZ", acceptDownloads: true });
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
let draftBody = "";
page.on("request", (r) => r.url().endsWith("/api/ai/draft") && (draftBody = r.postData() ?? ""));

// NAMUNA ish
await page.goto(`${BASE}/holatlar/mahsulot-kelmadi`);
await page.getByTestId("scenario-demo").click();
await page.getByTestId("scenario-submit").click();
await page.getByTestId("scenario-save").click();
await page.waitForURL(/\/dalillar\/case_/);
const id = page.url().split("/dalillar/")[1].split("?")[0];

await page.goto(`${BASE}/murojaat?case=${id}`);
await page.getByTestId("complaint-next").click();
await page.getByTestId("complaint-template").selectOption({ index: 1 }).catch(() => {});
await page.getByTestId("complaint-recipient").fill("Onlayn do‘kon ma’muriyati");
await page.getByTestId("complaint-sender").fill("Sinov Foydalanuvchi");
await page.getByTestId("complaint-request").fill("To‘langan 150 000 so‘mni qaytarishingizni so‘rayman.");
await page.getByTestId("complaint-next").click();
await page.getByTestId("ai-draft-toggle").click();
const payload = await page.getByTestId("ai-draft-payload").innerText();
ok("qoralama: yuboriladigan matnda ism yo‘q", !payload.includes("Sinov Foydalanuvchi"), "");
await page.getByTestId("ai-draft").getByTestId("ai-consent").check();
await page.getByTestId("ai-draft-run").click();
await page.getByTestId("ai-draft-result").or(page.getByTestId("ai-error")).first().waitFor({ timeout: 90_000 });
const got = await page.getByTestId("ai-draft-result").count();
ok("qoralama: AI javobi keldi", got === 1, got ? "" : await page.getByTestId("ai-error").innerText());
ok("qoralama: so‘rovda ism/qabul qiluvchi yo‘q", draftBody.length > 0 && !draftBody.includes("Sinov Foydalanuvchi") && !draftBody.includes("Onlayn do‘kon ma’muriyati"), `${draftBody.length} bayt`);
if (got) {
  await page.getByTestId("ai-draft-apply").click();
  const content = await page.getByTestId("complaint-content").inputValue();
  ok("qoralama: o‘rinbosarlar brauzerda qaytarildi", content.includes("Sinov Foydalanuvchi") && !content.includes("[ISM]"), content.slice(0, 80).replace(/\n/g, " "));
  ok("qoralama: qonun moddasi to‘qilmagan", !/\d+\s*-?\s*modda/i.test(content));
  ok("qoralama: to‘ldirilmagan o‘rinbosarlar ko‘rsatildi", (await page.getByTestId("ai-draft-leftover").count()) === (/\[[A-Z_]{2,30}\]/.test(content) ? 1 : 0));
  await page.getByTestId("ai-draft").screenshot({ path: `${DIR}/ai-qoralama-desktop.png` });
  await page.getByTestId("complaint-save").click();
  await page.getByTestId("complaint-next").click();
  await page.getByTestId("complaint-approve").check();
  const [dl] = await Promise.all([page.waitForEvent("download"), page.getByTestId("complaint-pdf").click()]);
  const pdfPath = `${DIR}/ai-qoralama.pdf`;
  await dl.saveAs(pdfPath);
  const head = readFileSync(pdfPath).subarray(0, 5).toString();
  ok("qoralama: PDF yuklab olindi", head === "%PDF-", dl.suggestedFilename());
}

// Admin: haqiqiy ulanish sinovi
await page.goto(`${BASE}/admin/integratsiyalar`);
await page.getByTestId("gemini-card").waitFor();
await page.getByTestId("gemini-status").getByText(/Kalit sozlangan|Kalit yo/).waitFor();
const statusText = await page.getByTestId("gemini-status").innerText();
ok("admin: «Kalit sozlangan»", statusText.includes("Kalit sozlangan"), statusText.replace(/\n/g, " "));
const html = await page.content();
const env = readFileSync(".env.local", "utf8");
const key = ((env.match(/^GEMINI_API_KEY=(.*)$/m) ?? [])[1] ?? "").trim();
ok("admin: sahifada kalit qiymati yo‘q", key.length > 0 && !html.includes(key));
await page.getByTestId("gemini-test").click();
await page.getByTestId("gemini-test-ok").or(page.getByTestId("gemini-test-fail")).first().waitFor({ timeout: 60_000 });
const okCount = await page.getByTestId("gemini-test-ok").count();
ok("admin: ulanish sinovi", okCount === 1, okCount ? await page.getByTestId("gemini-test-ok").innerText() : await page.getByTestId("gemini-test-fail").innerText());
await page.getByTestId("gemini-card").screenshot({ path: `${DIR}/admin-gemini.png` });

// Audit: faqat tur/natija/ms
await page.goto(`${BASE}/admin/audit`);
await page.getByTestId("audit-search").fill("Gemini");
const auditText = await page.getByTestId("audit-table").innerText();
ok("audit: AI yozuvlari bor, matn yo‘q", auditText.includes("Gemini") && !auditText.includes("150 000 so‘mni"), "");

ok("konsolda xato yo‘q", errors.length === 0, errors.slice(0, 2).join(" | "));
await browser.close();
writeFileSync(`${DIR}/ui-check2.json`, JSON.stringify({ at: new Date().toISOString(), base: BASE, report }, null, 2));
const failed = report.filter((r) => !r.pass).length;
console.log(`\n${report.length - failed}/${report.length} PASS`);
