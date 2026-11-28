import { expect, test } from "@playwright/test";
import { createDemoCase } from "./helpers";

test("X07 bosh sahifa «yana» tugmasi, footer havolalari, katalog toifa/tartib filtrlari", async ({ page }) => {
  await page.goto("/");
  const cards = page.getByTestId("home-scenarios").getByTestId("scenario-card");
  await expect(cards).toHaveCount(6);
  await page.getByTestId("home-show-all").click();
  await expect(cards).toHaveCount(10);
  await page.getByTestId("home-show-all").click();
  await expect(cards).toHaveCount(6);
  await page.getByTestId("home-all-scenarios").click();
  await expect(page).toHaveURL(/\/holatlar$/);

  const footer = page.getByRole("contentinfo");
  const hrefs = await footer.getByRole("link").evaluateAll((els) => els.map((e) => e.getAttribute("href")));
  expect(hrefs).toEqual(expect.arrayContaining(["/holatlar", "/qollanma", "/manbalar", "/maxfiylik", "/biz-haqimizda", "/biz-haqimizda#fikr", "/admin"]));
  await footer.getByRole("link", { name: "Maxfiylik" }).click();
  await expect(page).toHaveURL(/\/maxfiylik$/);

  await page.goto("/holatlar");
  await expect(page.getByTestId("scenario-card")).toHaveCount(10);
  await page.getByTestId("scenario-category").selectOption("xabar");
  await expect(page.getByTestId("scenario-card")).toHaveCount(2);
  await page.getByTestId("scenario-clear").click();
  await page.getByLabel("Tartib").selectOption("alpha");
  const titles = await page.getByTestId("scenario-card").locator("h3").allInnerTexts();
  expect(titles).toEqual([...titles].sort((a, b) => a.localeCompare(b, "uz")));
});

test("X08 usta: faylni sudrab tashlash, qoralama sifatida saqlash, tozalash; chekni qayta boshlash", async ({ page }) => {
  await page.goto("/dalillar/yangi?holat=refund-muammo");
  await page.getByTestId("wizard-title").fill("Qoralama ish");
  await page.getByTestId("wizard-next").click();
  await page.getByTestId("wizard-next").click();
  await expect(page.getByTestId("wizard-step-1")).toBeVisible();
  await page.getByTestId("wizard-description").fill("Pulni qaytarishni so‘radim, javob yo‘q.");
  await page.getByTestId("wizard-next").click();
  const dt = await page.evaluateHandle(async () => {
    const data = new DataTransfer();
    const blob = await (await fetch("/demo/namuna-qr.png")).blob();
    data.items.add(new File([blob], "sudralgan.png", { type: "image/png" }));
    return data;
  });
  await page.locator('label:has([data-testid="wizard-files"])').dispatchEvent("drop", { dataTransfer: dt });
  await expect(page.getByTestId("pending-file")).toHaveCount(1);
  await page.getByTestId("wizard-save-draft").click();
  await page.waitForURL(/\/dalillar\/case_/);
  await expect(page.getByTestId("case-status")).toHaveValue("draft");
  await expect(page.getByTestId("summary-files")).toHaveText("1");

  await page.goto("/dalillar/yangi");
  await page.getByTestId("wizard-title").fill("Tashlab yuboriladigan");
  await page.getByTestId("wizard-discard").click();
  await expect(page.getByTestId("wizard-title")).toHaveValue("");

  await page.goto("/tekshiruv?tab=chek");
  await page.getByTestId("receipt-demo").click();
  await expect(page.getByTestId("receipt-amount")).toHaveValue("250 000");
  await page.getByTestId("receipt-compare").click();
  await expect(page.getByTestId("result")).toBeVisible();
  await page.getByTestId("receipt-reset").click();
  await expect(page.getByTestId("receipt-amount")).toHaveValue("");
  await expect(page.getByTestId("result")).toHaveCount(0);
});

test("X09 maxfiylik sahifasidan barcha dalillarni o‘chirish va ro‘yxatning toifa filtri", async ({ page }) => {
  await createDemoCase(page, "mahsulot-kelmadi");
  await createDemoCase(page, "kuryer-xabari");
  await page.goto("/dalillar");
  await page.getByLabel("Toifa").selectOption("kuryer");
  await expect(page.getByTestId("case-card")).toHaveCount(1);

  await page.goto("/maxfiylik");
  await expect(page.getByTestId("privacy-count")).toHaveText("2");
  await page.getByTestId("privacy-wipe").click();
  await page.getByTestId("confirm-ok").click();
  await expect(page.getByTestId("privacy-count")).toHaveText("0");
  await page.goto("/dalillar");
  await expect(page.getByTestId("cases-empty")).toBeVisible();
});

test("X10 admin: laboratoriyada test saqlash, manba va shablonni arxivlash, filtrlar", async ({ page }) => {
  await page.goto("/admin/test-lab");
  await expect(page.getByTestId("lab-row")).toHaveCount(16);
  await page.getByTestId("lab-input").fill("Salom! Ro'yxatdan o'tish uchun to'lov qiling, uydan ishlash.");
  await page.getByTestId("lab-run").click();
  await expect(page.getByTestId("lab-state")).toContainText("Belgilar bor");
  await page.getByTestId("lab-title").fill("DEMO — ish taklifi");
  await page.getByTestId("lab-save").click();
  await expect(page.getByTestId("lab-row")).toHaveCount(17);
  await page.getByTestId("lab-reload").click();
  await expect(page.getByTestId("toast").last()).toContainText("Qoidalar qayta yuklandi");
  await page.getByTestId("lab-run-all").click();
  await expect(page.getByTestId("lab-summary")).toHaveText("O‘tkazildi: 17 ta · PASS: 17 · FAIL: 0");

  await page.goto("/admin/qoidalar");
  await page.getByLabel("Daraja").selectOption("high");
  const high = await page.getByTestId("rules-row").count();
  expect(high).toBeGreaterThan(0);
  expect(high).toBeLessThan(18);

  await page.goto("/admin/manbalar");
  await page.locator('[data-testid="sources-row"][data-id="src-lex"]').getByTestId("sources-archive").click();
  await expect(page.locator('[data-testid="sources-row"][data-id="src-lex"]')).toContainText("Yo‘q");
  await page.goto("/manbalar");
  await expect(page.getByTestId("source-item")).toHaveCount(5);

  await page.goto("/admin/shablonlar");
  await page.locator('[data-testid="templates-row"][data-id="tpl-refund"]').getByTestId("templates-archive").click();
  await expect(page.locator('[data-testid="templates-row"][data-id="tpl-refund"]')).toContainText("Arxivlangan");
  const id = await createDemoCase(page);
  await page.goto(`/murojaat?case=${id}`);
  await page.getByTestId("complaint-next").click();
  const options = await page.getByTestId("complaint-template").locator("option").allInnerTexts();
  expect(options).not.toContain("Pulni qaytarish talabi");
  expect(options).toContain("Shikoyat (umumiy)");

  await page.goto("/admin/audit");
  await expect(page.getByTestId("audit-row").first()).toBeVisible();
  await page.getByLabel("Amal").selectOption("archive");
  await expect(page.getByTestId("audit-row")).toHaveCount(2);
});
