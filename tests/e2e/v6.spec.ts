import { expect, test, type Page } from "@playwright/test";
import { execSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { ROOT, collectErrors, createDemoCase, expectNoHorizontalOverflow, textOfPdf } from "./helpers";

// V6: o'lcham/zichlik/CLS kabi oldingi testlar o'lchamagan narsalar + AI integratsiyasining production xulqi.
const FX = path.join(ROOT, "tests/fixtures/generated");
const BIG = path.join(FX, "namuna-landshaft-4032x3024.jpg");
const TALL = path.join(FX, "namuna-uzun-chek-1080x4200.png");
const PORTRAIT = path.join(FX, "namuna-portret-3024x4032.jpg");

test.beforeAll(() => {
  if (!existsSync(path.join(FX, ".ok-v2"))) execSync("node scripts/make-fixtures.mjs", { cwd: ROOT, stdio: "ignore" });
});

async function cls(page: Page): Promise<number> {
  return page.evaluate(
    () =>
      new Promise<number>((resolve) => {
        let v = 0;
        new PerformanceObserver((l) => {
          for (const e of l.getEntries() as (PerformanceEntry & { value: number; hadRecentInput: boolean })[]) if (!e.hadRecentInput) v += e.value;
        }).observe({ type: "layout-shift", buffered: true });
        setTimeout(() => resolve(v), 1200);
      }),
  );
}

test("V01 6 MB rasm: thumbnail ≤ 160px, sahifa kengaymaydi, lightbox ekranga sig‘adi", async ({ page }) => {
  for (const vp of [
    { width: 375, height: 812 },
    { width: 1440, height: 900 },
  ]) {
    await page.setViewportSize(vp);
    await page.goto("/tekshiruv?tab=chek");
    await page.getByTestId("receipt-file").setInputFiles(BIG);
    const thumb = page.getByTestId("receipt-file-row").getByTestId("thumb");
    await expect(thumb.locator("img")).toBeVisible();
    const box = await thumb.boundingBox();
    expect(box!.height, `thumb balandligi @${vp.width}`).toBeLessThanOrEqual(160);
    expect(box!.width).toBeLessThanOrEqual(160);
    await expectNoHorizontalOverflow(page, `chek+6MB@${vp.width}`);
    await page.getByTestId("receipt-file-row").getByTestId("thumb-open").click();
    const img = page.getByTestId("lightbox-image");
    await expect(img).toBeVisible();
    const ib = await img.boundingBox();
    expect(ib!.height).toBeLessThanOrEqual(vp.height);
    expect(ib!.width).toBeLessThanOrEqual(vp.width);
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("lightbox")).toBeHidden();
  }
});

test("V02 ishga 3 ta katta rasm: grid thumbnail, har biri ≤ 160px, saqlangan thumb qayta ishlatiladi", async ({ page }) => {
  const id = await createDemoCase(page);
  await page.goto(`/dalillar/${id}?tab=dalillar`);
  await page.getByTestId("evidence-file").setInputFiles([BIG, TALL, PORTRAIT, path.join(FX, "namuna-hujjat.pdf")]);
  await expect(page.getByTestId("evidence-item")).toHaveCount(4, { timeout: 20_000 });
  // PDF: ikonka (rasm emas), sahifani kengaytirmaydi
  const pdfItem = page.getByTestId("evidence-item").filter({ hasText: "PDF" });
  await expect(pdfItem.getByTestId("thumb").locator("img")).toHaveCount(0);
  expect((await pdfItem.getByTestId("thumb").boundingBox())!.height).toBeLessThanOrEqual(160);
  // Lightbox va o'chirish
  // Attachment IDs are generated independently, so IndexedDB order is not
  // guaranteed. Pick an actual image card rather than assuming the first row.
  const imageItem = page.getByTestId("evidence-item").filter({ hasNotText: "PDF" }).first();
  await expect(imageItem.getByTestId("thumb").locator("img")).toBeVisible();
  await imageItem.getByTestId("thumb-open").click();
  await expect(page.getByTestId("lightbox-image")).toBeVisible();
  await page.getByTestId("lightbox-close").click();
  await expect(page.getByTestId("lightbox")).toBeHidden();
  await pdfItem.getByTestId("evidence-delete").click();
  await page.getByTestId("confirm-ok").click();
  await expect(page.getByTestId("evidence-item")).toHaveCount(3);
  for (const item of await page.getByTestId("evidence-item").all()) {
    await expect(item.getByTestId("thumb").locator("img")).toBeVisible();
    expect((await item.getByTestId("thumb").boundingBox())!.height).toBeLessThanOrEqual(160);
  }
  const hasThumb = await page.evaluate(
    () =>
      new Promise<number>((resolve) => {
        const r = indexedDB.open("dalilbox");
        r.onsuccess = () => {
          const tx = r.result.transaction("attachments", "readonly").objectStore("attachments").getAll();
          tx.onsuccess = () => resolve((tx.result as { thumb?: Blob }[]).filter((a) => a.thumb instanceof Blob && a.thumb.size < 60_000).length);
        };
      }),
  );
  expect(hasThumb).toBe(3);
  await page.setViewportSize({ width: 375, height: 812 });
  await expectNoHorizontalOverflow(page, "dalillar@375");
});

test("V03 CLS ≤ 0.1: tekshiruv, murojaat, ish ustasi (server searchParams)", async ({ page }) => {
  for (const url of ["/tekshiruv?tab=xabar", "/tekshiruv?tab=chek", "/murojaat", "/dalillar/yangi", "/holatlar"]) {
    await page.goto(url);
    expect(await cls(page), url).toBeLessThanOrEqual(0.1);
  }
});

test("V04 chek P0: 250000/150000 → farq 100 000; bo‘sh bank → ma’lumot yetmaydi; 250000/250000 → mos", async ({ page }) => {
  await page.goto("/tekshiruv?tab=chek");
  const run = async (bank: string | null) => {
    await page.getByTestId("receipt-amount").fill("250000");
    await page.getByTestId("receipt-next").click();
    if (bank === null) await page.getByTestId("bank-seen-unchecked").click();
    else {
      await page.getByTestId("bank-seen-yes").click();
      await page.getByTestId("bank-amount").fill(bank);
    }
    await page.getByTestId("receipt-compare").click();
  };
  await run("150000");
  await expect(page.getByTestId("result-headline")).toHaveText("Farq aniqlandi");
  await expect(page.getByTestId("compare-note").first()).toHaveText("Farq: 100 000 UZS");
  await page.getByTestId("receipt-new").click();
  await run(null);
  await expect(page.getByTestId("result-headline")).toHaveText("Tekshirish uchun ma’lumot yetmaydi");
  await page.getByTestId("receipt-new").click();
  await run("250 000");
  await expect(page.getByTestId("result-headline")).toHaveText("Qo‘lda kiritilgan ma’lumotlar mos");
  await expect(page.getByTestId("limitations")).toContainText("Bu bankdan olingan tasdiq emas");
});

test("V05 xavfli sxema va QR turlari", async ({ page }) => {
  await page.goto("/tekshiruv?tab=havola");
  for (const u of ["javascript:alert(1)", "data:text/html,<b>x</b>", "file:///C:/Windows"]) {
    await page.getByTestId("url-input").fill(u);
    await page.getByTestId("url-check").click();
    await expect(page.locator('[data-rule="url-dangerous-scheme"]'), u).toBeVisible();
  }
  await page.getByTestId("mode-qr").click();
  for (const [file, label] of [
    ["qr-wifi.png", "Wi-Fi"],
    ["qr-tel.png", "Telefon"],
    ["qr-matn.png", "Matn"],
  ]) {
    if (await page.getByTestId("qr-other").count()) await page.getByTestId("qr-other").click();
    await page.getByTestId("qr-file").setInputFiles(path.join(FX, file));
    await expect(page.getByTestId("qr-type"), file).toContainText(label);
    expect(await page.getByTestId("raw-content").locator("a").count()).toBe(0);
  }
  // QR bo'lmagan rasm: tushunarli xato, sahifa buzilmaydi, boshqa rasm tanlash mumkin
  await page.getByTestId("qr-other").click();
  await page.getByTestId("qr-file").setInputFiles(path.join(FX, "namuna-kvadrat-800.png"));
  await expect(page.getByTestId("urlqr-error")).toContainText("QR-kod o‘qilmadi");
  await page.getByTestId("qr-other").click();
  await expect(page.getByTestId("qr-file")).toBeAttached();
});

test("V06 PDF ilova rasmlari: har biri alohida sahifa, nom DalilBox_Murojaat_*.pdf", async ({ page }) => {
  test.setTimeout(120_000);
  const id = await createDemoCase(page);
  await page.goto(`/dalillar/${id}?tab=dalillar`);
  await page.getByTestId("evidence-file").setInputFiles([BIG, TALL]);
  await expect(page.getByTestId("evidence-item")).toHaveCount(2, { timeout: 20_000 });
  await page.goto(`/murojaat?case=${id}`);
  await page.getByTestId("complaint-next").click();
  await page.getByTestId("complaint-recipient").fill("Do‘kon");
  await page.getByTestId("complaint-sender").fill("Sinovchi");
  await page.getByTestId("complaint-request").fill("Pulni qaytaring, iltimos.");
  await page.getByTestId("complaint-next").click();
  await page.getByTestId("complaint-generate").click();
  await expect(page.getByTestId("complaint-a4")).toBeVisible();
  await page.getByTestId("complaint-next").click();
  await page.getByTestId("complaint-annex").check();
  await page.getByTestId("complaint-approve").check();
  const [dl] = await Promise.all([page.waitForEvent("download"), page.getByTestId("complaint-pdf").click()]);
  expect(dl.suggestedFilename()).toMatch(/^DalilBox_Murojaat_\d{4}-\d{2}-\d{2}\.pdf$/);
  const p = path.join(ROOT, "test-results", "annex.pdf");
  await dl.saveAs(p);
  const { text, pages } = await textOfPdf(new Uint8Array(readFileSync(p)));
  expect(text).toContain("Ilova 1:");
  expect(text).toContain("Ilova 2:");
  expect(pages).toBeGreaterThanOrEqual(3);
});

test("V07 holatlar: mobil «Filtrlar» tugmasi, chip’lar, sarlavha", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/holatlar");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Qaysi holatga duch keldingiz?");
  await expect(page.getByTestId("scenario-actor")).toBeHidden();
  await page.getByTestId("scenario-filter-toggle").click();
  await page.getByTestId("scenario-actor").selectOption("seller");
  await page.getByTestId("scenario-filter-apply").click();
  await expect(page.getByTestId("filter-chip")).toBeVisible();
  await page.getByTestId("category-chip-qr").click();
  await expect(page.getByTestId("scenario-card")).toHaveCount(1);
  await expectNoHorizontalOverflow(page, "holatlar@375");
});

test("V08 admin: mobil jadval karta ko‘rinishida, CSV audit BOM bilan, sahifalash", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/admin/qoidalar");
  await expect(page.getByTestId("rules-row").first()).toBeVisible();
  await expectNoHorizontalOverflow(page, "admin-qoidalar@375");
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/admin/sozlamalar");
  await page.getByTestId("demo-seed").click();
  // IndexedDB seed is asynchronous; wait for the UI confirmation before
  // navigating so audit pagination does not race the write on slower runs.
  await expect(page.getByTestId("demo-count")).toHaveText("2");
  await page.goto("/admin/audit");
  await expect(page.getByTestId("audit-page-info")).toBeVisible();
  const [dl] = await Promise.all([page.waitForEvent("download"), page.getByTestId("audit-export-csv").click()]);
  expect(dl.suggestedFilename()).toMatch(/\.csv$/);
  const p = path.join(ROOT, "test-results", "audit.csv");
  await dl.saveAs(p);
  const csv = readFileSync(p, "utf8");
  expect(csv.charCodeAt(0)).toBe(0xfeff);
  expect(csv).toContain('"Vaqt","Bo‘lim","Amal","Xulosa","Obyekt ID"');
});

test("AI01 production: AI yopiq, halol xabar, rozilisiz so‘rov yo‘q, lokal tekshiruv ishlaydi", async ({ page, request }) => {
  const errors = collectErrors(page);
  const status = await (await request.get("/api/ai/status")).json();
  expect(status.enabled).toBe(false);
  expect(status.dataRetention).toBe("not_stored");
  expect(status.activation).toBe("explicit_click");
  expect(JSON.stringify(status)).not.toMatch(/AIza|AQ\.[A-Za-z0-9_-]{20,}/);
  const posts: string[] = [];
  page.on("request", (r) => r.url().includes("/api/ai/") && r.method() === "POST" && posts.push(r.url()));
  await page.goto("/tekshiruv?tab=xabar");
  await page.getByTestId("msg-demo").selectOption({ index: 1 });
  await page.getByTestId("msg-check").click();
  await expect(page.getByTestId("result")).toBeVisible();
  await page.getByTestId("ai-message-toggle").click();
  await expect(page.getByTestId("ai-unavailable")).toBeVisible();
  await expect(page.getByTestId("ai-message-run")).toBeDisabled();
  await page.getByTestId("ai-message").getByTestId("ai-consent").check();
  await expect(page.getByTestId("ai-message-run")).toBeDisabled();
  await expect(page.getByTestId("ai-masked-text")).not.toContainText("8600");
  expect(posts).toEqual([]);
  await page.goto("/tekshiruv?tab=havola");
  await page.getByTestId("url-input").fill("https://example.uz");
  await page.getByTestId("url-check").click();
  await expect(page.getByTestId("ai-url-toggle")).toBeVisible();
  await expect(page.getByTestId("ai-screenshot-toggle")).toBeVisible();
  // Endpoint o'zi ham himoyalangan
  const bad = await request.post("/api/ai/message", { data: { consent: true, platform: "SMS", text: "sms kodni ayting" }, headers: { Origin: "https://evil.example" } });
  expect(bad.status()).toBe(403);
  const off = await request.post("/api/ai/message", { data: { consent: true, platform: "SMS", text: "sms kodni ayting" }, headers: { Origin: "http://localhost:3210" } });
  expect([503]).toContain(off.status());
  await page.goto("/admin/integratsiyalar");
  await expect(page.getByTestId("gemini-card")).toBeVisible();
  await expect(page.getByTestId("gemini-test")).toBeDisabled();
  expect(errors).toEqual([]);
});

test("AI02 xabardagi PII brauzerda maskalanadi (preview)", async ({ page }) => {
  await page.goto("/tekshiruv?tab=xabar");
  await page.getByTestId("msg-text").fill("Karta 8600 1234 5678 9012, tel +998 90 123 45 67, email a@b.uz — SMS kodni ayting");
  await page.getByTestId("ai-message-toggle").click();
  const masked = page.getByTestId("ai-masked-text");
  await expect(masked).toContainText("[KARTA]");
  await expect(masked).toContainText("[TELEFON]");
  await expect(masked).toContainText("[EMAIL]");
  await expect(masked).not.toContainText("8600");
});

test("V09 3 ta voqea: aralash tartibda qo‘shiladi → sana bo‘yicha tartiblanadi; o‘chirish soni kamaytiradi", async ({ page }) => {
  const id = await createDemoCase(page);
  await page.goto(`/dalillar/${id}?tab=voqealar`);
  const items = page.getByTestId("timeline-item");
  await expect(items.first()).toBeVisible(); // NAMUNA ishda forma voqealari bor — yuklanishini kutamiz
  const before = await items.count();
  for (const [date, title] of [
    ["2026-11-25", "V09-uchinchi"],
    ["2026-11-01", "V09-birinchi"],
    ["2026-11-12", "V09-ikkinchi"],
  ]) {
    await page.getByTestId("event-add").click();
    await page.getByTestId("event-date").fill(date);
    await page.getByTestId("event-title").fill(title);
    await page.getByTestId("event-save").click();
  }
  await expect(items).toHaveCount(before + 3);
  const texts = await items.allInnerTexts();
  const pos = ["V09-birinchi", "V09-ikkinchi", "V09-uchinchi"].map((t) => texts.findIndex((x) => x.includes(t)));
  expect(pos.every((p) => p >= 0)).toBe(true);
  expect(pos).toEqual([...pos].sort((a, b) => a - b));
  await page.reload();
  await expect(items).toHaveCount(before + 3);
  await items.filter({ hasText: "V09-ikkinchi" }).getByRole("button", { name: "Voqeani o‘chirish" }).click();
  await page.getByTestId("confirm-ok").click();
  await expect(items).toHaveCount(before + 2);
});
