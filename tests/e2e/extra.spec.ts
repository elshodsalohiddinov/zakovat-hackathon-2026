import { expect, test } from "@playwright/test";
import path from "node:path";
import { ROOT, createDemoCase } from "./helpers";

test.describe("almashish buferi", () => {
  test.use({ permissions: ["clipboard-read", "clipboard-write"] });

  test("X01 havolani nusxalash (tasdiq bilan) va xabarni xotiradan qo‘yish", async ({ page }) => {
    await page.goto("/tekshiruv?tab=havola");
    await page.getByTestId("url-input").fill("https://example.com/namuna");
    await page.getByTestId("url-check").click();
    await page.getByTestId("copy-raw").click();
    await expect(page.getByTestId("confirm-dialog")).toContainText("tekshirilmagan bo‘lishi mumkin");
    await page.getByTestId("confirm-ok").click();
    await expect(page.getByTestId("toast").last()).toContainText("nusxalandi");
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("https://example.com/namuna");

    await page.goto("/tekshiruv?tab=xabar");
    await page.evaluate(() => navigator.clipboard.writeText("SMS kodni ayting"));
    await page.getByRole("button", { name: "Xotiradan qo‘yish" }).click();
    await expect(page.getByTestId("msg-text")).toHaveValue("SMS kodni ayting");
    await page.getByTestId("msg-clear").click();
    await expect(page.getByTestId("msg-text")).toHaveValue("");
  });
});

test("X02 murojaatni chop etish tugmasi brauzer chop etish oynasini chaqiradi", async ({ page }) => {
  const id = await createDemoCase(page);
  await page.goto(`/murojaat?case=${id}`);
  await page.getByTestId("complaint-next").click();
  await page.getByTestId("complaint-recipient").fill("Do‘kon");
  await page.getByTestId("complaint-sender").fill("Sinovchi");
  await page.getByTestId("complaint-request").fill("Pulni qaytaring.");
  await page.getByTestId("complaint-next").click();
  await page.getByTestId("complaint-generate").click();
  await page.getByTestId("complaint-next").click();
  await expect(page.getByTestId("complaint-print")).toBeDisabled();
  await page.getByTestId("complaint-approve").check();
  await page.evaluate(() => {
    const w = window as unknown as { __printed: number; print: () => void };
    w.__printed = 0;
    w.print = () => {
      w.__printed += 1;
    };
  });
  await page.getByTestId("complaint-print").click();
  expect(await page.evaluate(() => (window as unknown as { __printed: number }).__printed)).toBe(1);
  await page.getByTestId("complaint-back").click();
  await expect(page.getByTestId("complaint-step-2")).toBeVisible();
});

test("X03 ish: qayd va voqeani tahrirlash/o‘chirish, checklist → «tayyor», bitta ish eksporti, ro‘yxat filtrlari", async ({ page }) => {
  const id = await createDemoCase(page);

  await page.getByTestId("tab-qaydlar").click();
  await expect(page.getByTestId("observation")).toHaveCount(1);
  await page.getByRole("button", { name: "Qaydni o‘chirish" }).click();
  await page.getByTestId("confirm-ok").click();
  await expect(page.getByTestId("observation")).toHaveCount(0);
  await expect(page.getByText("Tekshiruv qaydlari yo‘q")).toBeVisible();

  await page.getByTestId("tab-voqealar").click();
  const before = await page.getByTestId("timeline-item").count();
  await page.getByRole("button", { name: "Voqeani tahrirlash" }).first().click();
  await page.getByTestId("event-title").fill("Tahrirlangan voqea");
  await page.getByTestId("event-save").click();
  await expect(page.getByTestId("timeline")).toContainText("Tahrirlangan voqea");
  await page.getByTestId("event-delete").first().click();
  await page.getByTestId("confirm-ok").click();
  await expect(page.getByTestId("timeline-item")).toHaveCount(before - 1);

  await page.getByTestId("tab-checklist").click();
  const items = page.getByTestId("checklist-item");
  const n = await items.count();
  await page.getByRole("button", { name: /bandini o‘chirish$/ }).first().click();
  await expect(items).toHaveCount(n - 1);
  for (let i = 0; i < n - 1; i += 1) {
    await items.nth(i).getByRole("checkbox").click();
    await expect(items.nth(i).getByRole("checkbox")).toBeChecked();
  }
  await page.getByRole("button", { name: "«Murojaatga tayyor» deb belgilash" }).click();
  await expect(page.getByTestId("case-status")).toHaveValue("ready");

  const [download] = await Promise.all([page.waitForEvent("download"), page.getByTestId("case-actions").click().then(() => page.getByTestId("case-export-one").click())]);
  expect(download.suggestedFilename()).toMatch(/^dalilbox-ish-/);

  await createDemoCase(page, "soxta-taklif");
  await page.goto("/dalillar");
  await expect(page.getByTestId("case-card")).toHaveCount(2);
  await page.getByTestId("case-status-filter").selectOption("ready");
  await expect(page.getByTestId("case-card")).toHaveCount(1);
  await page.getByRole("button", { name: "Tozalash", exact: true }).click();
  await page.getByTestId("case-search").fill("investitsiya");
  await expect(page.getByTestId("case-card")).toHaveCount(1);
  await page.getByTestId("case-search").fill("");
  const card = page.getByTestId("case-card").filter({ has: page.locator(`a[href="/dalillar/${id}"]`) });
  await card.getByTestId("case-menu").click();
  const [single] = await Promise.all([page.waitForEvent("download"), card.getByTestId("case-export").click()]);
  expect(single.suggestedFilename()).toMatch(/^dalilbox-ish-/);
  await expect(card.getByTestId("case-export")).toBeHidden();
  await card.getByTestId("case-menu").click();
  await card.getByRole("link", { name: "Tahrirlash" }).click();
  await expect(page.getByTestId("case-edit-form")).toBeVisible();
});

test("X04 admin: nusxa olish va o‘chirish, qoidalar eksport/import, FAQ qo‘shish, tez o‘tish, menyuni yig‘ish", async ({ page }) => {
  await page.goto("/admin/holatlar");
  await page.getByRole("button", { name: "Nusxa olish: Pul to‘landi, mahsulot kelmadi" }).click();
  await expect(page.getByTestId("f-slug")).toHaveValue("mahsulot-kelmadi-nusxa");
  await page.getByTestId("scenarios-save").click();
  await expect(page.getByTestId("scenarios-row")).toHaveCount(11);
  await page.getByRole("button", { name: "O‘chirish: Pul to‘landi, mahsulot kelmadi (nusxa)" }).click();
  await page.getByTestId("confirm-ok").click();
  await expect(page.getByTestId("scenarios-row")).toHaveCount(10);
  await expect(page.getByRole("button", { name: "O‘chirish: Soxta to‘lov cheki" })).toHaveCount(0);

  await page.goto("/admin/qoidalar");
  const [dl] = await Promise.all([page.waitForEvent("download"), page.getByTestId("rules-export").click()]);
  const rulesPath = path.join(ROOT, "test-results", "rules.json");
  await dl.saveAs(rulesPath);
  await page.getByTestId("rules-import-file").setInputFiles(rulesPath);
  await expect(page.getByTestId("toast").last()).toContainText("18 ta qoida import qilindi");
  await page.getByTestId("rules-reset").click();
  await page.getByTestId("confirm-ok").click();
  await expect(page.getByTestId("rules-row")).toHaveCount(18);

  await page.goto("/admin/qollanmalar");
  await page.getByTestId("tab-faqs").click();
  await page.getByTestId("faqs-add").click();
  await page.getByTestId("f-question").fill("E2E savoli: demo ishlaydimi?");
  await page.getByTestId("f-answer").fill("Ha, faqat shu brauzerda.");
  await page.getByTestId("faqs-save").click();
  await expect(page.getByTestId("faqs-row")).toHaveCount(7);
  await page.goto("/qollanma");
  await expect(page.getByTestId("faq-list")).toContainText("E2E savoli: demo ishlaydimi?");

  await page.goto("/admin");
  await page.locator("#admin-jump").fill("Audit");
  await expect(page).toHaveURL(/\/admin\/audit$/);
  await page.getByRole("button", { name: "Menyuni yig‘ish" }).click();
  await expect(page.getByRole("button", { name: "Menyuni kengaytirish" })).toBeVisible();
  await page.getByRole("link", { name: "Sozlamalar" }).click();
  await expect(page.getByTestId("admin-title")).toHaveText("Sozlamalar");
});

test("X05 admin: fikr javobi va eksport, audit filtr/eksport/tozalash, namuna olib tashlash, animatsiya sozlamasi", async ({ page }) => {
  await page.goto("/admin/sozlamalar");
  await page.getByTestId("demo-seed").click();
  await expect(page.getByTestId("demo-count")).toHaveText("2");
  await page.locator("#set-reduce").click();
  await expect(page.locator("html")).toHaveAttribute("data-reduce-motion", "true");

  await page.goto("/admin/feedback");
  await expect(page.getByTestId("fb-item")).toHaveCount(2);
  await page.getByTestId("fb-item").first().getByLabel("Javob qoralamasi (yuborilmaydi)").fill("Rahmat, ko‘rib chiqamiz.");
  await page.getByTestId("fb-item").first().getByRole("button", { name: "Qoralamani saqlash" }).click();
  await expect(page.getByTestId("toast").last()).toContainText("yuborilmadi");
  await page.reload();
  await expect(page.getByTestId("fb-item").first().getByLabel("Javob qoralamasi (yuborilmaydi)")).toHaveValue("Rahmat, ko‘rib chiqamiz.");
  const [fb] = await Promise.all([page.waitForEvent("download"), page.getByTestId("fb-export").click()]);
  expect(fb.suggestedFilename()).toMatch(/^dalilbox-fikrlar-/);

  await page.goto("/admin/audit");
  await expect(page.getByTestId("audit-row").first()).toBeVisible();
  const total = await page.getByTestId("audit-row").count();
  expect(total).toBeGreaterThan(0);
  await page.getByTestId("audit-search").fill("Namuna");
  await expect(page.getByTestId("audit-row")).toHaveCount(1);
  const [au] = await Promise.all([page.waitForEvent("download"), page.getByTestId("audit-export").click()]);
  expect(au.suggestedFilename()).toMatch(/^dalilbox-audit-/);
  await page.getByTestId("audit-clear").click();
  await page.getByTestId("confirm-ok").click();
  await expect(page.getByText("Audit tarixi bo‘sh")).toBeVisible();

  await page.goto("/admin/sozlamalar");
  await page.getByTestId("demo-remove").click();
  await expect(page.getByTestId("demo-count")).toHaveText("0");
});

test("X06 admin: to‘liq zaxiradan katalogni tiklash (import bilan)", async ({ page }) => {
  await page.goto("/admin/holatlar");
  await page.locator('[data-testid="scenarios-row"][data-id="sc-05"]').getByTestId("scenarios-edit").click();
  await page.getByTestId("f-titleUz").fill("Bank nomidan soxta xabar (zaxiradan)");
  await page.getByTestId("scenarios-save").click();
  await expect(page.locator('[data-testid="scenarios-row"][data-id="sc-05"]')).toContainText("(zaxiradan)");

  await page.goto("/admin/sozlamalar");
  const [dl] = await Promise.all([page.waitForEvent("download"), page.getByTestId("backup-full").click()]);
  const backupPath = path.join(ROOT, "test-results", "full-backup.json");
  await dl.saveAs(backupPath);
  await page.getByTestId("reset-scenarios").click();
  await page.getByTestId("confirm-ok").click();
  await page.goto("/holatlar/soxta-bank-xabari");
  await expect(page.getByTestId("scenario-title")).toHaveText("Soxta bank xabari");

  await page.goto("/admin/sozlamalar");
  await page.getByTestId("backup-import").click();
  await page.getByTestId("import-file").setInputFiles(backupPath);
  await expect(page.getByTestId("import-summary")).toBeVisible();
  await page.getByLabel(/Katalog \(holatlar/).check();
  await page.getByTestId("import-confirm").click();
  await expect(page.getByTestId("toast").last()).toContainText("katalog yangilandi");
  await page.goto("/holatlar/soxta-bank-xabari");
  await expect(page.getByTestId("scenario-title")).toHaveText("Bank nomidan soxta xabar (zaxiradan)");
});
