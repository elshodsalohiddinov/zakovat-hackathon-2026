import { expect, test } from "@playwright/test";
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import QRCode from "qrcode";
import { DEMO_PNG, ROOT, collectErrors, createDemoCase, expectNoHorizontalOverflow, pngBuffer, textOfPdf } from "./helpers";

const FORM_SLUGS = ["soxta-dokon", "mahsulot-kelmadi", "ijtimoiy-tarmoq", "soxta-bank-xabari", "kuryer-xabari", "sifatsiz-mahsulot", "refund-muammo", "soxta-taklif"];
const ALL_SLUGS = ["soxta-chek", ...FORM_SLUGS.slice(0, 4), "qr-kod", ...FORM_SLUGS.slice(4)];

test("T01 bosh sahifa: CTA lar, tezkor kartalar, cheklovlar, mobil menyu", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Onlayn xaridlaringizni xavfsiz qiling");
  await expect(page.getByTestId("hero-trust")).toContainText("Bankdan to‘lov tasdiqlanmaydi");
  await expect(page.getByTestId("home-limits")).toContainText("Bank tasdig‘ini bermaymiz");
  const quick = page.getByTestId("quick-card");
  await expect(quick).toHaveCount(4);
  expect(await quick.evaluateAll((els) => els.map((e) => e.getAttribute("href")))).toEqual(["/tekshiruv?tab=chek", "/tekshiruv?tab=havola", "/tekshiruv?tab=xabar", "/murojaat"]);

  await page.getByTestId("hero-cta-how").click();
  await expect(page).toHaveURL(/#qanday-ishlaydi$/);
  await page.getByTestId("hero-cta-check").click();
  await expect(page).toHaveURL(/\/tekshiruv$/);
  await page.goto("/");
  await page.getByTestId("hero-cta-cases").click();
  await expect(page).toHaveURL(/\/dalillar\/yangi$/);
  await page.getByTestId("header-cases").click();
  await expect(page).toHaveURL(/\/dalillar$/);

  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto("/");
  await expectNoHorizontalOverflow(page, "home@375");
  await page.getByTestId("menu-toggle").click();
  await expect(page.getByTestId("mobile-menu")).toBeVisible();
  await page.getByTestId("mobile-menu").getByRole("link", { name: "Holatlar" }).click();
  await expect(page).toHaveURL(/\/holatlar$/);
  await expect(page.getByTestId("mobile-menu")).toBeHidden();
});

test("T02 persona tanlovi va 10 ta holat sahifasi", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByTestId("home-scenarios").getByTestId("scenario-card")).toHaveCount(10);
  await page.getByTestId("persona-sotuvchi").click();
  await expect(page).toHaveURL(/rol=sotuvchi/);
  await expect(page.getByTestId("home-scenarios")).toHaveAttribute("data-persona", "sotuvchi");
  const slugs = await page.getByTestId("home-scenarios").getByTestId("scenario-card").evaluateAll((els) => els.map((e) => e.getAttribute("data-slug")));
  expect(slugs).toContain("soxta-chek");
  expect(slugs).not.toContain("mahsulot-kelmadi");
  await page.getByTestId("persona-hamma").click();
  await expect(page.getByTestId("home-scenarios")).toHaveAttribute("data-persona", "hamma");

  await page.goto("/holatlar");
  await expect(page.getByTestId("scenario-card")).toHaveCount(10);
  await page.getByTestId("scenario-search").fill("qr");
  await expect(page.getByTestId("scenario-card")).toHaveCount(1);
  await page.getByTestId("scenario-search").fill("mavjud-emas-xyz");
  await expect(page.getByText("Hech narsa topilmadi")).toBeVisible();
  await page.getByTestId("scenario-clear").click();
  await page.getByTestId("scenario-actor").selectOption("seller");
  const sellerCount = await page.getByTestId("scenario-card").count();
  expect(sellerCount).toBeLessThan(10);

  for (const slug of ALL_SLUGS) {
    await page.goto(`/holatlar/${slug}`);
    await expect(page.getByTestId("scenario-title")).toBeVisible();
    await expect(page.getByTestId("open-case-cta")).toHaveAttribute("href", `/dalillar/yangi?holat=${slug}`);
  }
  await page.goto("/holatlar/bunday-holat-yoq");
  await expect(page.getByText("Bunday holat topilmadi")).toBeVisible();
});

test("T03 chek: fayl, qo‘lda ma’lumot, solishtirish, ishga saqlash, refresh", async ({ page }) => {
  await page.goto("/tekshiruv?tab=chek");
  await page.getByTestId("receipt-file").setInputFiles(DEMO_PNG);
  await expect(page.getByAltText("Kichik ko‘rinish: namuna-qr.png")).toBeVisible();
  await page.getByTestId("receipt-amount").fill("250 000");
  await page.getByTestId("receipt-datetime").fill("2026-11-20T14:05");
  await page.getByTestId("receipt-next").click();
  await page.getByTestId("bank-seen-yes").click();
  await page.getByTestId("bank-amount").fill("25 000");
  await page.getByTestId("receipt-compare").click();
  const result = page.getByTestId("result");
  await expect(result).toHaveAttribute("data-compare", "MISMATCH");
  await expect(page.getByTestId("result-headline")).toHaveText("Farq aniqlandi");
  await expect(page.getByTestId("compare-note").first()).toHaveText("Farq: 225 000 UZS");
  await expect(page.getByTestId("limitations")).toContainText("Bu bankdan olingan tasdiq emas");

  await page.getByTestId("add-to-case").click();
  await page.getByTestId("save-title").fill("Chek sinovi E2E");
  await page.getByTestId("save-case").click();
  await expect(page.getByTestId("save-success")).toBeVisible();
  await page.getByTestId("open-case").click();
  await page.waitForURL(/\/dalillar\/case_/);
  await expect(page.getByTestId("case-title")).toHaveText("Chek sinovi E2E");
  await expect(page.getByTestId("summary-files")).toHaveText("1");
  await page.reload();
  await expect(page.getByTestId("case-title")).toHaveText("Chek sinovi E2E");
  await page.getByTestId("tab-qaydlar").click();
  await expect(page.getByTestId("observation")).toHaveCount(1);
  await expect(page.getByTestId("observation")).toContainText("Farq aniqlandi");
});

test("T04 chek: bank tekshirilmagan holat, noto‘g‘ri fayl, OCR yo‘qligi halol aytiladi", async ({ page }) => {
  await page.goto("/tekshiruv?tab=chek");
  await expect(page.getByText("Avtomatik o‘qish (OCR) ulanmagan")).toBeVisible();
  await page.getByTestId("receipt-next").click();
  await expect(page.getByText("Chekdagi summani to‘g‘ri kiriting")).toBeVisible();
  await page.getByTestId("receipt-amount").fill("120000");
  await page.getByTestId("receipt-next").click();
  await page.getByTestId("bank-seen-unchecked").click();
  await page.getByTestId("receipt-compare").click();
  await expect(page.getByTestId("result")).toHaveAttribute("data-compare", "UNKNOWN");
  await expect(page.getByTestId("result-headline")).toHaveText("Tekshirish uchun ma’lumot yetmaydi");
  await page.getByTestId("receipt-back").click();
  await page.getByTestId("receipt-file").setInputFiles({ name: "virus.exe", mimeType: "application/octet-stream", buffer: Buffer.from("MZ fake") });
  await expect(page.getByTestId("file-error")).toContainText("qabul qilinmaydi");
  await page.getByTestId("receipt-file").setInputFiles({ name: "soxta.png", mimeType: "image/png", buffer: Buffer.from("bu png emas") });
  await expect(page.getByTestId("file-error")).toContainText("rasm yoki PDF ga o‘xshamaydi");
  const body = (await page.locator("body").innerText()).toLowerCase();
  expect(body).not.toContain("bank tasdiqladi");
  expect(body).not.toContain("100% xavfsiz");
});

test("T05 havola: tuzilish tahlili, hech qanday so‘rov yuborilmaydi", async ({ page }) => {
  const external: string[] = [];
  page.on("request", (r) => {
    const host = new URL(r.url()).hostname;
    if (host !== "localhost") external.push(r.url());
  });
  await page.goto("/tekshiruv?tab=havola");
  await page.getByTestId("url-check").click();
  await expect(page.getByTestId("urlqr-error")).toHaveText("Havolani kiriting.");
  await page.getByTestId("url-input").fill("https://bank.uz@192.0.2.5/kirish");
  await page.getByTestId("url-check").click();
  await expect(page.locator('[data-rule="url-userinfo"]')).toBeVisible();
  await expect(page.locator('[data-rule="url-ip"]')).toBeVisible();
  await expect(page.getByTestId("detail-Sayt nomi (hostname)")).toHaveText("192.0.2.5");
  await expect(page.getByTestId("detail-Obro‘ tekshiruvi")).toHaveText("Reputatsiya API bilan tasdiqlanmagan");
  await page.getByTestId("url-input").fill("bu havola emas");
  await page.getByTestId("url-check").click();
  await expect(page.getByTestId("result")).toHaveAttribute("data-state", "insufficient");
  expect(external.filter((u) => !u.startsWith("https://fonts."))).toEqual([]);
});

test("T06 QR: brauzerda o‘qiladi, havola ochilmaydi; oddiy matn havola deb belgilanmaydi", async ({ page }) => {
  const external: string[] = [];
  page.on("request", (r) => {
    if (new URL(r.url()).hostname === "192.0.2.10") external.push(r.url());
  });
  await page.goto("/tekshiruv?tab=havola");
  await page.getByTestId("mode-qr").click();
  await page.getByTestId("qr-demo").click();
  await expect(page.getByTestId("raw-content")).toHaveText("http://192.0.2.10/tolov?namuna=1");
  await expect(page.locator('[data-rule="url-ip"]')).toBeVisible();
  await expect(page).toHaveURL(/\/tekshiruv\?tab=havola$/);
  expect(await page.getByTestId("raw-content").locator("a").count()).toBe(0);
  expect(external).toEqual([]);

  const textQr = path.join(ROOT, "test-results", "matn-qr.png");
  writeFileSync(textQr, await QRCode.toBuffer("Stol raqami 12. Rahmat!", { width: 300 }));
  await page.getByRole("button", { name: "Boshqa rasm" }).click();
  await page.getByTestId("qr-file").setInputFiles(textQr);
  await expect(page.getByTestId("raw-content")).toHaveText("Stol raqami 12. Rahmat!");
  await expect(page.getByTestId("detail-Tur")).toHaveText("Matn");
  await expect(page.getByTestId("limitations")).toContainText("QR ichida URL emas, matn mavjud.");
});

test("T07 xabar: belgi → sabab → tavsiya; belgi yo‘q ≠ xavfsiz; HTML bajarilmaydi", async ({ page }) => {
  await page.goto("/tekshiruv?tab=xabar");
  await page.getByTestId("msg-check").click();
  await expect(page.getByText("Xabar matnini kiriting")).toBeVisible();
  await page.getByTestId("msg-demo").selectOption({ label: "Soxta «bank xodimi»" });
  await expect(page.getByTestId("msg-counter")).not.toHaveText(/^0 /);
  await page.getByTestId("msg-check").click();
  const otp = page.locator('[data-rule="otp-code"]');
  await expect(otp).toBeVisible();
  await expect(otp).toContainText("Nega muhim:");
  await expect(otp).toContainText("Tavsiya:");
  await expect(page.getByTestId("result-count")).toContainText("ehtiyot darajasi: yuqori");

  await page.getByTestId("msg-text").fill("Salom, ertaga uchrashamizmi?");
  await page.getByTestId("msg-check").click();
  await expect(page.getByTestId("result")).toHaveAttribute("data-state", "no-findings");
  await expect(page.getByText("Ko‘rib chiqilgan matnda belgi topilmadi. Bu xavfsizlik kafolati emas.")).toBeVisible();

  await page.getByTestId("msg-text").fill('<img src=x onerror="window.__xss=1"> parolni yuboring');
  await page.getByTestId("msg-check").click();
  await expect(page.locator('[data-rule="password"]')).toContainText('onerror="window.__xss=1">');
  expect(await page.evaluate(() => (window as unknown as { __xss?: number }).__xss)).toBeUndefined();

  await page.getByTestId("add-to-case").click();
  await page.getByTestId("save-case").click();
  await expect(page.getByTestId("save-success")).toBeVisible();
});

test("T08 barcha 10 holat: to‘g‘ri kiritish ishga saqlanadi, noto‘g‘ri kiritish rad etiladi", async ({ page }) => {
  test.setTimeout(180_000);
  for (const slug of FORM_SLUGS) {
    await page.goto(`/holatlar/${slug}`);
    await page.getByTestId("scenario-submit").click();
    await expect(page.getByTestId("form-errors"), `${slug}: bo‘sh forma rad etilishi kerak`).toBeVisible();
    await createDemoCase(page, slug);
    await expect(page.getByTestId("case-title").locator("..").getByText("NAMUNA")).toBeVisible();
  }
  // 01: chek solishtiruvi holat sahifasida
  await page.goto("/holatlar/soxta-chek");
  await page.getByTestId("receipt-demo").click();
  await page.getByTestId("receipt-next").click();
  await page.getByTestId("receipt-compare").click();
  await expect(page.getByTestId("result")).toHaveAttribute("data-compare", "UNKNOWN");
  await page.getByTestId("add-to-case").click();
  await page.getByTestId("save-case").click();
  await expect(page.getByTestId("save-success")).toBeVisible();
  // 06: QR holat sahifasida
  await page.goto("/holatlar/qr-kod");
  await page.getByTestId("qr-demo").click();
  await expect(page.getByTestId("raw-content")).toBeVisible();
  await page.getByTestId("add-to-case").click();
  await page.getByTestId("save-case").click();
  await expect(page.getByTestId("save-success")).toBeVisible();

  await page.goto("/dalillar");
  await expect(page.getByTestId("case-card")).toHaveCount(10);
});

test("T09 ish ustasi: validatsiya, avtosaqlash, fayl, saqlash, refresh, voqealar", async ({ page }) => {
  await page.goto("/dalillar/yangi?holat=mahsulot-kelmadi");
  await expect(page.getByTestId("wizard-scenario")).toHaveValue("mahsulot-kelmadi");
  await page.getByTestId("wizard-next").click();
  await expect(page.getByText("Ish sarlavhasini kiriting.")).toBeVisible();
  await page.getByTestId("wizard-title").fill("Ustadan yaratilgan ish");
  await page.reload();
  await expect(page.getByTestId("wizard-title")).toHaveValue("Ustadan yaratilgan ish");
  await page.getByTestId("wizard-next").click();
  await expect(page.getByTestId("wizard-step-1")).toBeVisible();
  await page.getByTestId("wizard-description").fill("Qisqa");
  await page.getByTestId("wizard-amount").fill("abc");
  await page.getByTestId("wizard-next").click();
  await expect(page.getByText("Voqeani kamida bir-ikki jumla bilan yozing.")).toBeVisible();
  await expect(page.getByText("Summani to‘g‘ri kiriting (masalan, 150 000).")).toBeVisible();
  await page.getByTestId("wizard-description").fill("Do‘kondan g‘ilof buyurtma qildim, to‘ladim, lekin kelmadi.");
  await page.getByTestId("wizard-amount").fill("150 000");
  await page.getByTestId("wizard-date").fill("2026-11-10");
  await page.getByTestId("wizard-seller").fill("Sinov do‘koni");
  await page.getByTestId("wizard-next").click();
  await page.getByTestId("wizard-files").setInputFiles(DEMO_PNG);
  await expect(page.getByTestId("pending-file")).toHaveCount(1);
  await page.getByTestId("wizard-next").click();
  await expect(page.getByTestId("wizard-summary")).toContainText("150 000 UZS");
  await page.getByTestId("wizard-save").click();
  await expect(page.getByTestId("wizard-error")).toContainText("tasdiqlang");
  await page.getByTestId("wizard-confirm").check();
  await page.getByTestId("wizard-save").click();
  await page.waitForURL(/\/dalillar\/case_/);
  await expect(page.getByTestId("case-title")).toHaveText("Ustadan yaratilgan ish");
  await expect(page.getByTestId("summary-files")).toHaveText("1");

  await page.reload();
  await page.getByTestId("tab-voqealar").click();
  await expect(page.getByTestId("timeline-item")).toHaveCount(1);
  await page.getByTestId("event-add").click();
  await page.getByTestId("event-save").click();
  await expect(page.getByText("Voqea nomini kiriting.")).toBeVisible();
  await page.getByTestId("event-date").fill("2026-11-15");
  await page.getByTestId("event-title").fill("Sotuvchi javob bermay qo‘ydi");
  await page.getByTestId("event-save").click();
  await expect(page.getByTestId("timeline-item")).toHaveCount(2);
  await expect(page.getByTestId("timeline-item").last()).toContainText("Sotuvchi javob bermay qo‘ydi");

  await page.goto("/dalillar");
  await expect(page.getByTestId("case-card")).toHaveCount(1);
  await expect(page.getByTestId("case-card")).toContainText("1 ta fayl");
  await page.goto("/dalillar/yangi");
  await expect(page.getByTestId("wizard-title")).toHaveValue("");
});

test("T10 ishni tahrirlash, dalil qo‘shish/o‘chirish, checklist, status, o‘chirish", async ({ page }) => {
  const id = await createDemoCase(page);
  await page.getByTestId("case-edit").click();
  await page.getByTestId("edit-title").fill("Tahrirlangan sarlavha");
  await page.getByTestId("edit-amount").fill("xyz");
  await page.getByTestId("edit-save").click();
  await expect(page.getByText("Summani to‘g‘ri kiriting.")).toBeVisible();
  await page.getByTestId("edit-amount").fill("99 000");
  await page.getByTestId("edit-save").click();
  await expect(page.getByTestId("case-title")).toHaveText("Tahrirlangan sarlavha");

  await page.getByTestId("tab-dalillar").click();
  await page.getByTestId("evidence-file").setInputFiles(DEMO_PNG);
  await expect(page.getByTestId("evidence-item")).toHaveCount(1);
  await page.getByTestId("evidence-edit").click();
  await page.getByTestId("evidence-name").fill("tolov-skrinshoti.png");
  await page.getByTestId("evidence-save").click();
  await expect(page.getByTestId("evidence-item")).toContainText("tolov-skrinshoti.png");
  await page.getByTestId("evidence-delete").click();
  await page.getByTestId("confirm-ok").click();
  await expect(page.getByTestId("evidence-item")).toHaveCount(0);

  await page.getByTestId("tab-checklist").click();
  const items = page.getByTestId("checklist-item");
  const n = await items.count();
  expect(n).toBeGreaterThan(0);
  await items.first().getByRole("checkbox").click();
  await expect(items.first().getByRole("checkbox")).toBeChecked();
  await expect(page.getByTestId("checklist-progress")).toContainText(`1 / ${n}`);
  await page.getByTestId("checklist-new").fill("Kuryer bilan yozishma");
  await page.getByTestId("checklist-add").click();
  await expect(items).toHaveCount(n + 1);

  await page.getByTestId("case-status").selectOption("ready");
  await expect(page.getByTestId("status-log")).toContainText("Murojaatga tayyor");
  await page.reload();
  await expect(page.getByTestId("case-status")).toHaveValue("ready");

  await page.getByTestId("case-actions").click();
  await page.getByTestId("case-delete-open").click();
  await page.getByTestId("confirm-ok").click();
  await page.waitForURL(/\/dalillar$/);
  await expect(page.getByTestId("cases-empty")).toBeVisible();
  await page.goto(`/dalillar/${id}`);
  await expect(page.getByTestId("case-missing")).toBeVisible();
});

test("T11 eksport, to‘liq o‘chirish, import va buzilgan faylni rad etish", async ({ page }) => {
  await page.goto("/tekshiruv?tab=chek");
  await page.getByTestId("receipt-file").setInputFiles(DEMO_PNG);
  await page.getByTestId("receipt-amount").fill("50000");
  await page.getByTestId("receipt-next").click();
  await page.getByTestId("receipt-compare").click();
  await page.getByTestId("add-to-case").click();
  await page.getByTestId("save-title").fill("Eksport sinovi");
  await page.getByTestId("save-case").click();
  await expect(page.getByTestId("save-success")).toBeVisible();

  await page.goto("/dalillar");
  await expect(page.getByTestId("case-card")).toHaveCount(1);
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByTestId("export-all").click()]);
  const backupPath = path.join(ROOT, "test-results", "backup.json");
  await download.saveAs(backupPath);
  const backup = JSON.parse(readFileSync(backupPath, "utf8"));
  expect(backup.app).toBe("dalilbox");
  expect(backup.cases).toHaveLength(1);
  expect(backup.attachments).toHaveLength(1);
  expect(Buffer.from(backup.attachments[0].dataBase64, "base64").equals(pngBuffer())).toBe(true);

  await page.getByTestId("more-actions").click();
  await page.getByTestId("wipe-open").click();
  await page.getByTestId("wipe-next").click();
  await page.getByTestId("wipe-confirm").click();
  await expect(page.getByTestId("cases-empty")).toBeVisible();
  await page.reload();
  await expect(page.getByTestId("cases-empty")).toBeVisible();

  const bad = path.join(ROOT, "test-results", "bad.json");
  writeFileSync(bad, "{oops");
  await page.getByTestId("import-open").click();
  await page.getByTestId("import-file").setInputFiles(bad);
  await expect(page.getByTestId("import-error")).toHaveText("Fayl JSON formatida emas yoki buzilgan.");
  await expect(page.getByTestId("import-confirm")).toBeDisabled();
  await page.getByTestId("import-file").setInputFiles(backupPath);
  await expect(page.getByTestId("import-summary")).toContainText("1 ta ish, 1 ta dalil fayli");
  await page.getByTestId("import-confirm").click();
  await expect(page.getByTestId("case-card")).toHaveCount(1);
  await expect(page.getByTestId("case-card")).toContainText("1 ta fayl");
});

test("T12–T13 murojaat: yetishmovchilik, tahrir, tasdiq, haqiqiy PDF (o‘zbekcha, NAMUNA)", async ({ page }) => {
  const id = await createDemoCase(page);
  await page.goto(`/murojaat?case=${id}`);
  await expect(page.getByTestId("complaint-active-case")).toBeVisible();
  await expect(page.getByTestId("complaint-missing")).toContainText("Dalil fayllari biriktirilmagan");
  await page.getByTestId("complaint-next").click();
  await page.getByTestId("complaint-next").click();
  await expect(page.getByText("Ism-familiyangizni kiriting.")).toBeVisible();
  await page.getByTestId("complaint-recipient").fill("Namuna Do‘kon ma’muriyati");
  await page.getByTestId("complaint-sender").fill("Gʻulom O‘tkirov");
  await page.getByTestId("complaint-request").fill("To‘langan 150 000 so‘mni qaytarishingizni so‘rayman.");
  await page.getByTestId("complaint-next").click();
  await page.getByTestId("complaint-next").click();
  await expect(page.getByTestId("toast").last()).toContainText("Avval qoralamani yarating.");
  await page.getByTestId("complaint-generate").click();
  const content = page.getByTestId("complaint-content");
  await expect(content).toHaveValue(/Kimdan: Gʻulom O‘tkirov/);
  await expect(content).toHaveValue(/Va’da qilingan yetkazish sanasi/);
  await content.fill(`${await content.inputValue()}\n\nQo‘shimcha: kirillcha matn — Ўзбекистон, тўлов.\n${"Uzun qator. ".repeat(400)}`);
  await expect(page.getByTestId("complaint-preview")).toContainText("Ўзбекистон, тўлов");
  await page.getByTestId("complaint-save").click();
  await page.getByTestId("complaint-next").click();
  await expect(page.getByTestId("complaint-pdf")).toBeDisabled();
  await page.getByTestId("complaint-approve").check();
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByTestId("complaint-pdf").click()]);
  expect(download.suggestedFilename()).toMatch(/^DalilBox_Murojaat_\d{4}-\d{2}-\d{2}\.pdf$/);
  const pdfPath = path.join(ROOT, "test-results", "murojaat.pdf");
  await download.saveAs(pdfPath);
  const bytes = new Uint8Array(readFileSync(pdfPath));
  expect(new TextDecoder().decode(bytes.slice(0, 5))).toBe("%PDF-");
  const { text, pages } = await textOfPdf(bytes);
  expect(pages).toBeGreaterThan(1);
  expect(text).toContain("Gʻulom O‘tkirov");
  expect(text).toContain("Ўзбекистон, тўлов");
  expect(text).toContain("NAMUNA");
  expect(text).toContain(`Sahifa 1 / ${pages}`);

  await page.reload();
  await page.getByTestId("complaint-next").click();
  await expect(page.getByTestId("complaint-sender")).toHaveValue("Gʻulom O‘tkirov");
  await page.getByTestId("complaint-next").click();
  await expect(page.getByTestId("complaint-content")).toHaveValue(/Ўзбекистон, тўлов/);
});

test("T12b murojaat: ish bo‘lmasa yo‘naltiradi", async ({ page }) => {
  await page.goto("/murojaat");
  await expect(page.getByTestId("complaint-empty")).toBeVisible();
  await page.getByTestId("complaint-empty").getByRole("link", { name: "Yangi ish yaratish" }).click();
  await expect(page).toHaveURL(/\/dalillar\/yangi$/);
});

test("T14 qo‘llanma, manbalar, maxfiylik, biz haqimizda, 404", async ({ page }) => {
  await page.goto("/qollanma");
  await expect(page.getByTestId("guide-article")).toHaveCount(6);
  await page.getByTestId("guide-search").fill("OTP");
  await expect(page.getByTestId("guide-article")).toHaveCount(1);
  await page.goto("/manbalar");
  await page.goto("/qollanma#bank-kirimini-tekshirish");
  await expect(page.locator("#bank-kirimini-tekshirish")).toBeVisible();

  await page.goto("/manbalar");
  await expect(page.getByTestId("source-item")).toHaveCount(6);
  await expect(page.getByTestId("source-status").first()).toHaveText("Tekshirilsin");
  for (const a of await page.getByTestId("source-item").getByRole("link").all()) {
    await expect(a).toHaveAttribute("rel", "noopener noreferrer");
    expect(await a.getAttribute("href")).toMatch(/^https:\/\//);
  }

  await page.goto("/maxfiylik");
  await expect(page.getByText("serverga yoki uchinchi tomon xizmatiga yuborilmaydi")).toBeVisible();
  await expect(page.getByTestId("privacy-count")).toHaveText("0");

  await page.goto("/biz-haqimizda");
  await expect(page.getByText("Claude Code (Anthropic)")).toBeVisible();
  await expect(page.getByText("Kiritilishi kerak").first()).toBeVisible();

  const res = await page.goto("/bunday-sahifa-yoq");
  expect(res?.status()).toBe(404);
  await expect(page.getByText("Bunday sahifa topilmadi")).toBeVisible();
  await page.getByTestId("nf-scenarios").click();
  await expect(page).toHaveURL(/\/holatlar$/);
});

test("T15 konsol xatolari, hydration xatolari va buzilgan resurslar yo‘q", async ({ page }) => {
  const errors = collectErrors(page);
  const failed: string[] = [];
  page.on("response", (r) => {
    if (r.status() >= 400) failed.push(`${r.status()} ${r.url()}`);
  });
  const routes = ["/", "/tekshiruv", "/tekshiruv?tab=havola", "/tekshiruv?tab=xabar", "/holatlar", "/holatlar/soxta-chek", "/holatlar/qr-kod", "/holatlar/mahsulot-kelmadi", "/dalillar", "/dalillar/yangi", "/murojaat", "/qollanma", "/manbalar", "/maxfiylik", "/biz-haqimizda"];
  for (const r of routes) {
    await page.goto(r);
    await page.waitForLoadState("networkidle");
  }
  expect(failed).toEqual([]);
  expect(errors).toEqual([]);
});
