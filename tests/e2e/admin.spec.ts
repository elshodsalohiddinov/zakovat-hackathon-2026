import { expect, test } from "@playwright/test";
import { collectErrors, createDemoCase, expectNoHorizontalOverflow } from "./helpers";

test("A01–A02 admin: LOCAL DEMO belgisi, haqiqiy lokal raqamlar va bo‘sh holatlar", async ({ page }) => {
  const errors = collectErrors(page);
  const failed: string[] = [];
  page.on("response", (r) => {
    if (r.status() >= 400) failed.push(`${r.status()} ${r.url()}`);
  });
  await page.goto("/admin");
  await expect(page.getByTestId("local-demo-badge")).toHaveText("LOCAL DEMO");
  await expect(page.getByTestId("admin-disclaimer")).toContainText("faqat shu brauzerdagi demo kontent");
  await expect(page.getByTestId("kpi-Lokal ishlar")).toHaveText("0");
  await expect(page.getByTestId("kpi-Faol holatlar")).toHaveText("10");
  await expect(page.getByTestId("kpi-Yoqilgan qoidalar")).toHaveText("18");
  await expect(page.getByTestId("chart-empty")).toBeVisible();
  await expect(page.getByTestId("system-status")).toContainText("Qoidalar dvigateli");
  await expect(page.getByTestId("system-not-connected")).toContainText("Bank va davlat API — ulanmagan");
  await expect(page.getByTestId("system-not-connected")).toContainText("Gemini AI — ixtiyoriy");

  await page.goto("/admin/sozlamalar");
  await page.getByTestId("demo-seed").click();
  await expect(page.getByTestId("demo-count")).toHaveText("2");
  await page.goto("/admin");
  await expect(page.getByTestId("kpi-Lokal ishlar")).toHaveText("2");
  await expect(page.getByTestId("chart")).toBeVisible();
  await expect(page.getByTestId("activity")).toBeVisible();
  await page.goto("/dalillar");
  await expect(page.getByTestId("case-card").first()).toContainText("NAMUNA");
  expect(failed).toEqual([]);
  expect(errors).toEqual([]);
});

test("A03 holatlar: qo‘shish, tahrirlash, arxivlash → ochiq sayt shu brauzerda yangilanadi", async ({ page }) => {
  await page.goto("/admin/holatlar");
  await expect(page.getByTestId("scenarios-row")).toHaveCount(10);
  await page.getByTestId("scenarios-add").click();
  await page.getByTestId("scenarios-save").click();
  await expect(page.getByTestId("scenarios-editor")).toContainText("Bu maydonni to‘ldiring.");
  await page.getByTestId("f-titleUz").fill("Sinov holati E2E");
  await page.getByTestId("f-slug").fill("Noto'g'ri Slug");
  await page.getByTestId("f-descriptionUz").fill("Admin orqali qo‘shilgan sinov holati.");
  await page.getByTestId("list-add-Kerakli dalillar").click();
  await page.getByLabel("Kerakli dalillar 1").fill("Sinov skrinshoti");
  await page.getByTestId("scenarios-save").click();
  await expect(page.getByTestId("scenarios-editor")).toContainText("Slug faqat kichik lotin harflari");
  await page.getByTestId("f-slug").fill("soxta-chek");
  await page.getByTestId("scenarios-save").click();
  await expect(page.getByTestId("scenarios-editor")).toContainText("Bu slug band.");
  await page.getByTestId("f-slug").fill("sinov-holati");
  await page.getByTestId("scenarios-save").click();
  await expect(page.getByTestId("scenarios-row")).toHaveCount(11);

  await page.goto("/holatlar");
  await expect(page.getByTestId("scenario-count")).toHaveText("11 ta holat ko‘rsatilmoqda");
  await page.goto("/holatlar/sinov-holati");
  await expect(page.getByTestId("scenario-title")).toHaveText("Sinov holati E2E");

  await page.goto("/admin/holatlar");
  await page.locator('[data-testid="scenarios-row"][data-id="sc-01"]').getByTestId("scenarios-edit").click();
  await page.getByTestId("f-titleUz").fill("Soxta chek (tahrirlangan)");
  await page.getByTestId("scenarios-save").click();
  await page.locator('[data-testid="scenarios-row"][data-id="sc-02"]').getByTestId("scenarios-archive").click();
  await expect(page.locator('[data-testid="scenarios-row"][data-id="sc-02"]')).toContainText("Arxivlangan");
  await expect(page.locator('[data-testid="scenarios-row"][data-id="sc-01"]')).toContainText("tahrirlangan");
  await page.goto("/holatlar/soxta-chek");
  await expect(page.getByTestId("scenario-title")).toHaveText("Soxta chek (tahrirlangan)");
  await page.goto("/holatlar");
  await page.reload();
  await expect(page.getByTestId("scenario-count")).toHaveText("10 ta holat ko‘rsatilmoqda");
  const slugs = await page.getByTestId("scenario-card").evaluateAll((els) => els.map((e) => e.getAttribute("data-slug")));
  expect(slugs).not.toContain("soxta-dokon");
  await page.goto("/holatlar/soxta-dokon");
  await expect(page.getByText("Bu holat arxivlangan")).toBeVisible();

  await page.goto("/admin/holatlar");
  await page.getByTestId("scenarios-reset").click();
  await page.getByTestId("confirm-ok").click();
  await expect(page.getByTestId("scenarios-row")).toHaveCount(10);
});

test("A04 qoidalar: o‘chirish/yoqish, yangi qoida, xavfli regex rad → test-lab va ochiq tekshiruv o‘zgaradi", async ({ page }) => {
  await page.goto("/tekshiruv?tab=xabar");
  await page.getByTestId("msg-text").fill("Iltimos, tasdiqlash kodi kerak");
  await page.getByTestId("msg-check").click();
  await expect(page.locator('[data-rule="otp-code"]')).toBeVisible();

  await page.goto("/admin/qoidalar");
  await page.getByTestId("rule-toggle-otp-code").getByRole("switch").click();
  await expect(page.getByTestId("rule-toggle-otp-code").getByRole("switch")).toHaveAttribute("aria-checked", "false");

  await page.goto("/admin/test-lab");
  await page.getByTestId("lab-sample").selectOption("lab-otp");
  await page.getByTestId("lab-run").click();
  await expect(page.locator('[data-rule="otp-code"]')).toHaveCount(0);
  await page.getByTestId("lab-run-all").click();
  await expect(page.locator('[data-testid="lab-row"][data-status="FAIL"]')).not.toHaveCount(0);

  await page.goto("/tekshiruv?tab=xabar");
  await page.getByTestId("msg-text").fill("Iltimos, tasdiqlash kodi kerak");
  await page.getByTestId("msg-check").click();
  await expect(page.locator('[data-rule="otp-code"]')).toHaveCount(0);

  await page.goto("/admin/qoidalar");
  await page.getByTestId("rule-toggle-otp-code").getByRole("switch").click();
  await page.getByTestId("rules-add").click();
  await page.getByTestId("f-title").fill("DEMO qoida E2E");
  await page.getByTestId("f-matcherType").selectOption("regex");
  await page.getByLabel("Kalit so‘zlar yoki ifodalar 1").fill("(a+)+");
  await page.getByTestId("f-reason").fill("Sinov sababi");
  await page.getByTestId("f-advice").fill("Sinov tavsiyasi");
  await page.getByTestId("rules-save").click();
  await expect(page.getByTestId("rules-editor")).toContainText("Ichma-ich takrorlash");
  await page.getByLabel("Kalit so‘zlar yoki ifodalar 1").fill("zakovat-sinov-\\d+");
  await page.getByTestId("rule-test-input").fill("bu zakovat-sinov-42 matni");
  await expect(page.getByTestId("rule-test-result")).toContainText("Mos keldi");
  await page.getByTestId("rules-save").click();
  await expect(page.getByTestId("rules-row")).toHaveCount(19);

  await page.goto("/tekshiruv?tab=xabar");
  await page.getByTestId("msg-text").fill("Salom, zakovat-sinov-7 va tasdiqlash kodi kerak");
  await page.getByTestId("msg-check").click();
  await expect(page.getByTestId("finding").filter({ hasText: "DEMO qoida E2E" })).toBeVisible();
  await expect(page.locator('[data-rule="otp-code"]')).toBeVisible();

  await page.goto("/admin/test-lab");
  await page.getByTestId("lab-run-all").click();
  await expect(page.getByTestId("lab-summary")).toHaveText("O‘tkazildi: 16 ta · PASS: 16 · FAIL: 0");
});

test("A05 shablon tahriri murojaat qoralamasiga ta’sir qiladi; noma’lum o‘rinbosar rad etiladi", async ({ page }) => {
  await page.goto("/admin/shablonlar");
  await page.locator('[data-testid="templates-row"][data-id="tpl-shikoyat"]').getByTestId("templates-edit").click();
  const body = page.getByTestId("f-body");
  const original = await body.inputValue();
  await body.fill(`${original}\n{{evil}}`);
  await page.getByTestId("templates-save").click();
  await expect(page.getByTestId("templates-editor")).toContainText("Noma’lum o‘rinbosar: {{evil}}");
  await body.fill(`${original}\nQOSHIMCHA-QATOR-E2E: {{senderName}}`);
  await expect(page.getByTestId("template-preview")).toContainText("QOSHIMCHA-QATOR-E2E: Namuna Namunayev");
  await page.getByTestId("templates-save").click();
  await expect(page.locator('[data-testid="templates-row"][data-id="tpl-shikoyat"]')).toContainText("v2");

  const id = await createDemoCase(page);
  await page.goto(`/murojaat?case=${id}`);
  await page.getByTestId("complaint-next").click();
  await page.getByTestId("complaint-template").selectOption("tpl-shikoyat");
  await page.getByTestId("complaint-recipient").fill("Do‘kon");
  await page.getByTestId("complaint-sender").fill("Sinovchi");
  await page.getByTestId("complaint-request").fill("Pulni qaytaring, iltimos.");
  await page.getByTestId("complaint-next").click();
  await page.getByTestId("complaint-generate").click();
  await expect(page.getByTestId("complaint-content")).toHaveValue(/QOSHIMCHA-QATOR-E2E: Sinovchi/);
});

test("A06 qo‘llanma va FAQ tahriri ochiq sahifada ko‘rinadi", async ({ page }) => {
  await page.goto("/admin/qollanmalar");
  await page.locator('[data-testid="guides-row"][data-id="guide-otp"]').getByTestId("guides-edit").click();
  await page.getByTestId("f-title").fill("OTP kodni hech kimga bermang (yangilangan)");
  await expect(page.getByTestId("guide-preview")).toContainText("(yangilangan)");
  await page.getByTestId("guides-save").click();
  await page.getByTestId("tab-faqs").click();
  await page.locator('[data-testid="faqs-row"][data-id="faq-1"]').getByTestId("faqs-archive").click();

  await page.goto("/qollanma");
  await expect(page.getByRole("heading", { name: "OTP kodni hech kimga bermang (yangilangan)" })).toBeVisible();
  await expect(page.getByTestId("faq-list")).not.toContainText("DalilBox chek haqiqiyligini tasdiqlaydimi?");
  await page.goto("/");
  await expect(page.getByText("DalilBox chek haqiqiyligini tasdiqlaydimi?")).toHaveCount(0);
});

test("A07 manbalar: https talabi, halol tekshiruv holati, ochiq sahifada yangilanish", async ({ page }) => {
  await page.goto("/admin/manbalar");
  await page.getByTestId("sources-add").click();
  await page.getByTestId("f-title").fill("Sinov manbasi E2E");
  await page.getByTestId("f-publisher").fill("Sinov tashkiloti");
  await page.getByTestId("f-url").fill("http://example.com");
  await page.getByTestId("sources-save").click();
  await expect(page.getByTestId("sources-editor")).toContainText("Faqat https://");
  await page.getByTestId("f-url").fill("https://example.com/manba");
  await page.getByTestId("f-status").selectOption("reviewed");
  await page.getByTestId("sources-save").click();
  await expect(page.getByTestId("sources-editor")).toContainText("tekshirilgan sanani kiriting");
  await page.getByTestId("f-checkedAt").fill("2026-11-28");
  await page.getByTestId("sources-save").click();
  await expect(page.getByTestId("sources-row")).toHaveCount(7);

  await page.goto("/manbalar");
  const item = page.getByTestId("source-item").filter({ hasText: "Sinov manbasi E2E" });
  await expect(item).toBeVisible();
  await expect(item.getByTestId("source-status")).toHaveText("Ko‘rib chiqilgan");
  await expect(page.getByTestId("source-item").filter({ hasText: "Lex.uz" }).getByTestId("source-status")).toHaveText("Tekshirilsin");
});

test("A08 fikr: ochiq formada lokal saqlanadi → adminda ko‘rinadi → hal qilinadi → o‘chiriladi", async ({ page }) => {
  await page.goto("/biz-haqimizda#fikr");
  await page.getByTestId("fb-submit").click();
  await expect(page.getByText("Fikringizni kamida bir jumla bilan yozing.")).toBeVisible();
  await page.getByTestId("fb-category").selectOption("bug");
  await page.getByTestId("fb-message").fill("E2E sinov fikri: tugma ishlamadi.");
  await page.getByTestId("fb-submit").click();
  await expect(page.getByTestId("toast").last()).toContainText("serverga yuborilmadi");

  await page.goto("/admin/feedback");
  await expect(page.getByTestId("fb-item")).toHaveCount(1);
  await expect(page.getByTestId("fb-counts")).toHaveText("Jami: 1 · Yangi: 1 · Ko‘rib chiqildi: 0 · Yopildi: 0");
  await page.getByTestId("fb-status").selectOption("reviewed");
  await expect(page.getByTestId("fb-counts")).toHaveText("Jami: 1 · Yangi: 0 · Ko‘rib chiqildi: 1 · Yopildi: 0");
  await page.getByTestId("fb-resolve").click();
  await expect(page.getByTestId("fb-counts")).toHaveText("Jami: 1 · Yangi: 0 · Ko‘rib chiqildi: 0 · Yopildi: 1");
  await page.getByTestId("fb-delete").click();
  await page.getByTestId("confirm-ok").click();
  await expect(page.getByTestId("fb-item")).toHaveCount(0);
});

test("A09 sozlamalar: ko‘rinish sozlamasi saqlanadi, to‘liq zaxira yuklanadi, reset ishlaydi", async ({ page }) => {
  await page.goto("/admin/sozlamalar");
  await page.locator("#set-compact").click();
  await expect(page.locator("html")).toHaveAttribute("data-compact", "true");
  await page.reload();
  await expect(page.locator("#set-compact")).toHaveAttribute("aria-checked", "true");
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-compact", "true");

  await page.goto("/admin/sozlamalar");
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByTestId("backup-full").click()]);
  expect(download.suggestedFilename()).toMatch(/^dalilbox-toliq-/);

  await page.getByTestId("demo-seed").click();
  await expect(page.getByTestId("demo-count")).toHaveText("2");
  await page.getByTestId("settings-reset-all").click();
  await page.getByTestId("confirm-ok").click();
  await expect(page.getByTestId("confirm-ok")).toBeDisabled();
  await page.getByTestId("confirm-text").fill("noto‘g‘ri");
  await expect(page.getByTestId("confirm-ok")).toBeDisabled();
  await page.getByTestId("confirm-text").fill("O‘CHIRISH");
  await page.getByTestId("confirm-ok").click();
  await expect(page.getByTestId("demo-count")).toHaveText("0");
  await expect(page.locator("#set-compact")).toHaveAttribute("aria-checked", "false");
});

test("A10 audit o‘zgarishlarni yozadi, lekin ish matnini yozmaydi", async ({ page }) => {
  await page.goto("/dalillar/yangi?holat=soxta-taklif");
  await page.getByTestId("wizard-title").fill("Audit sinovi");
  await page.getByTestId("wizard-next").click();
  await page.getByTestId("wizard-description").fill("MAXFIY-MATN-12345 karta 8600 1234 5678 9012 shu yerda");
  await page.getByTestId("wizard-next").click();
  await page.getByTestId("wizard-next").click();
  await page.getByTestId("wizard-confirm").check();
  await page.getByTestId("wizard-save").click();
  await page.waitForURL(/\/dalillar\/case_/);

  await page.goto("/admin/audit");
  await expect(page.getByTestId("audit-row").first()).toBeVisible();
  const table = await page.getByTestId("audit-table").innerText();
  expect(table).toContain("Ish yaratildi");
  expect(table).not.toContain("MAXFIY-MATN-12345");
  expect(table).not.toContain("8600");
  expect(table).not.toContain("Audit sinovi");
});

test("A11 integratsiyalar haqiqiy holatni ko‘rsatadi; PDF va QR sinovi brauzerda bajariladi", async ({ page }) => {
  await page.goto("/admin/integratsiyalar");
  const rows = page.getByTestId("integration-row");
  await expect(rows).toHaveCount(10);
  await expect(page.getByTestId("integrations-live").getByTestId("integration-row")).toHaveCount(4);
  // Web Risk kaliti testda yo'q → «ulanmagan»; sandbox ham ulanmagan.
  await expect(page.getByTestId("integrations-off").getByTestId("integration-row")).toHaveCount(6);
  await expect(rows.filter({ hasText: "Google Web Risk" })).toContainText("ULANMAGAN");
  await expect(rows.filter({ hasText: "izolyatsiyada" })).toContainText("ULANMAGAN");
  await expect(rows.filter({ hasText: "OCR" })).toContainText("ULANMAGAN");
  // Gemini alohida kartada: production'da (bu testlar) yoqilmagan, sinov tugmasi o'chiq, kalit qiymati ko'rinmaydi.
  await expect(page.getByTestId("gemini-card")).toBeVisible();
  await expect(page.getByTestId("gemini-test")).toBeDisabled();
  await expect(rows.filter({ hasText: "Bank va to‘lov" })).toContainText("REJADA");
  await expect(rows.filter({ hasText: "PDF generatori" })).toContainText("Bu sessiyada sinalmagan");
  await page.getByTestId("probe-pdf").click();
  await expect(rows.filter({ hasText: "PDF generatori" })).toContainText("ISHLAYAPTI (hozir sinaldi)");
  await page.getByTestId("probe-qr").click();
  await expect(rows.filter({ hasText: "QR o‘quvchi" })).toContainText("ISHLAYAPTI (hozir sinaldi)");
  await expect(rows.filter({ hasText: "Joylashtirish" })).toContainText("LOKAL");
});

test("A12 admin mobil menyu va gorizontal siljish yo‘q", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto("/admin");
  await expectNoHorizontalOverflow(page, "admin@375");
  await page.getByTestId("admin-menu-toggle").click();
  await expect(page.getByTestId("admin-drawer")).toBeVisible();
  await page.getByTestId("admin-drawer").getByRole("link", { name: "Qoidalar" }).click();
  await expect(page).toHaveURL(/\/admin\/qoidalar$/);
  await expect(page.getByTestId("admin-title")).toHaveText("Qoidalar");
  await expect(page.getByTestId("admin-drawer")).toBeHidden();
  await expectNoHorizontalOverflow(page, "admin/qoidalar@375");
});

test("A13 admin sahifalarida konsol xatolari yo‘q", async ({ page }) => {
  const errors = collectErrors(page);
  for (const r of ["/admin", "/admin/holatlar", "/admin/qoidalar", "/admin/test-lab", "/admin/shablonlar", "/admin/qollanmalar", "/admin/manbalar", "/admin/feedback", "/admin/integratsiyalar", "/admin/sozlamalar", "/admin/audit"]) {
    await page.goto(r);
    await page.waitForLoadState("networkidle");
    await expect(page.getByTestId("admin-title")).toBeVisible();
  }
  expect(errors).toEqual([]);
});
