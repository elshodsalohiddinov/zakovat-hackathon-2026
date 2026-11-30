import { chromium, expect, test, type Page } from "@playwright/test";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import QRCode from "qrcode";
import { ROOT, collectErrors, expectNoHorizontalOverflow, textOfPdf } from "./helpers";

// Barcha havolalar zararsiz .test / .example domenlar. Hech bir test tekshirilayotgan hostga borishi kerak emas.
const SECRET = "SECRETtoken123456789abcdef";
const TOKEN_URL = `https://bank.example.test@evil.example.test/login?token=${SECRET}&lang=uz`;

function watchForeign(page: Page): string[] {
  const out: string[] = [];
  page.on("request", (r) => {
    const u = new URL(r.url());
    // blob:/data: — brauzer ichidagi lokal rasm ko'rinishi, tarmoq so'rovi emas
    if (u.protocol.startsWith("http") && u.hostname !== "localhost" && !u.hostname.startsWith("fonts.")) out.push(r.url());
  });
  return out;
}

async function scanUrl(page: Page, url: string) {
  await page.getByTestId("url-input").fill(url);
  await page.getByTestId("url-check").click();
  await expect(page.getByTestId("result")).toBeVisible();
}

test("S01 havola: maxfiy qismlar yashiriladi, tashqi so‘rov yo‘q, tashqi baza «ulanmagan», AI «mavjud emas»", async ({ page }) => {
  const foreign = watchForeign(page);
  const errors = collectErrors(page);
  await page.goto("/tekshiruv?tab=havola");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Havola va QR tekshiruvi");
  await scanUrl(page, TOKEN_URL);
  await expect(page.getByTestId("result")).toHaveAttribute("data-overall", "suspicious");
  await expect(page.locator('[data-rule="url-userinfo"]')).toBeVisible();
  await expect(page.getByTestId("raw-content")).not.toContainText(SECRET);
  await expect(page.getByTestId("raw-content")).toContainText("lang=uz");
  await expect(page.getByTestId("masked-note")).toBeVisible();
  await expect(page.getByTestId("result-external")).toHaveText("so‘ralmagan");
  expect(await page.locator("[data-testid=result] a[href*='example.test']").count()).toBe(0);
  // Tashqi baza: ochilganda faqat o'z serverimizdan holat so'raladi
  await page.getByTestId("external-toggle").click();
  await expect(page.getByTestId("external-unconfigured")).toBeVisible();
  await expect(page.getByTestId("external-run")).toHaveCount(0);
  await page.getByTestId("ai-url-toggle").click();
  await expect(page.getByTestId("ai-unavailable")).toBeVisible();
  expect(foreign).toEqual([]);
  expect(errors).toEqual([]);
});

test("S02 saqlash → sahifa yangilanadi → qayd joyida; sir saqlanmagan; PDF xulosada ham sir yo‘q", async ({ page }) => {
  await page.goto("/tekshiruv?tab=havola");
  await scanUrl(page, TOKEN_URL);
  const download = page.waitForEvent("download");
  await page.getByTestId("scan-pdf").click();
  const file = await download;
  expect(file.suggestedFilename()).toMatch(/^DalilBox_Havola_tekshiruvi_\d{4}-\d{2}-\d{2}\.pdf$/);
  const pdf = await textOfPdf(new Uint8Array(await (await import("node:fs/promises")).readFile(await file.path())));
  expect(pdf.text).toContain("sertifikati");
  expect(pdf.text).not.toContain(SECRET);

  await page.getByTestId("add-to-case").click();
  await page.getByTestId("save-title").fill("Shubhali havola (S02)");
  await page.getByTestId("save-case").click();
  await expect(page.getByTestId("save-success")).toBeVisible();
  await expect(page.getByTestId("save-persisted")).toBeVisible();
  await page.getByTestId("open-case").click();
  await page.waitForURL(/\/dalillar\/case_/);
  await page.reload();
  await page.getByRole("tab", { name: /Tekshiruv qaydlari/ }).click();
  await expect(page.getByTestId("observation")).toHaveCount(1);
  await expect(page.getByTestId("observation")).toContainText("evil.example.test");
  await expect(page.getByTestId("observation")).not.toContainText(SECRET);
  const stored = await page.evaluate(
    () =>
      new Promise<string>((resolve) => {
        const r = indexedDB.open("dalilbox");
        r.onsuccess = () => {
          const all = r.result.transaction("cases").objectStore("cases").getAll();
          all.onsuccess = () => resolve(JSON.stringify(all.result));
        };
      }),
  );
  expect(stored).toContain("Shubhali havola (S02)");
  expect(stored).not.toContain(SECRET);
});

test("S03 brauzer to‘liq yopilib qayta ochilganda saqlangan ish qoladi (doimiy profil)", async ({ baseURL }) => {
  const dir = mkdtempSync(path.join(tmpdir(), "dalilbox-profile-"));
  try {
    let ctx = await chromium.launchPersistentContext(dir, { channel: "chrome", baseURL, locale: "uz-UZ" });
    let page = ctx.pages()[0] ?? (await ctx.newPage());
    await page.goto("/tekshiruv?tab=havola");
    await scanUrl(page, "http://0x7f.1/tolov");
    await expect(page.locator('[data-rule="url-ip-encoded"]')).toBeVisible();
    await page.getByTestId("add-to-case").click();
    await page.getByTestId("save-title").fill("Qayta ochish sinovi");
    await page.getByTestId("save-case").click();
    await expect(page.getByTestId("save-success")).toBeVisible();
    await ctx.close();

    ctx = await chromium.launchPersistentContext(dir, { channel: "chrome", baseURL, locale: "uz-UZ" });
    page = ctx.pages()[0] ?? (await ctx.newPage());
    await page.goto("/dalillar");
    await expect(page.getByTestId("case-card").filter({ hasText: "Qayta ochish sinovi" })).toHaveCount(1);
    await ctx.close();
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("S04 QR: Wi-Fi paroli ko‘rinmaydi; matn ichidagi havolalar alohida tekshiriladi", async ({ page }) => {
  const wifi = path.join(ROOT, "test-results", "wifi-secret.png");
  writeFileSync(wifi, await QRCode.toBuffer("WIFI:T:WPA;S:Kafe;P:WifiParolSUPERSECRET;;", { width: 300 }));
  const text = path.join(ROOT, "test-results", "matn-havola.png");
  writeFileSync(text, await QRCode.toBuffer(`Chegirma! https://a.example.test/x?token=${SECRET} va http://0x7f.1/`, { width: 400 }));
  const foreign = watchForeign(page);
  await page.goto("/tekshiruv?tab=havola");
  await page.getByTestId("mode-qr").click();
  await page.getByTestId("qr-file").setInputFiles(wifi);
  await expect(page.getByTestId("qr-type")).toContainText("Wi-Fi");
  await expect(page.getByTestId("result")).not.toContainText("SUPERSECRET");
  await expect(page.getByTestId("detail-Parol")).toHaveText("bor (yashirildi)");

  await page.getByTestId("qr-other").click();
  await page.getByTestId("qr-file").setInputFiles(text);
  await expect(page.getByTestId("extracted-urls")).toBeVisible();
  await expect(page.getByTestId("extracted-urls")).not.toContainText(SECRET);
  await page.getByTestId("extracted-check-1").click();
  await expect(page.locator('[data-rule="url-ip-encoded"]')).toBeVisible();
  expect(foreign).toEqual([]);
});

test("S05 kamera: ruxsat berilmasa tushunarli xato; o‘chirish tugmasi ishlaydi", async ({ page, context }) => {
  await context.clearPermissions();
  await page.goto("/tekshiruv?tab=havola");
  await page.getByTestId("mode-camera").click();
  await expect(page.getByTestId("qr-camera")).toHaveCount(0); // tugma bosilmaguncha kamera so'ralmaydi
  await page.getByTestId("camera-start").click();
  await expect(page.getByTestId("camera-error")).toContainText(/ruxsat|kamera/i);
  await page.getByTestId("camera-stop").click();
  await expect(page.getByTestId("camera-start")).toBeVisible();
});

test("S06 kamera: soxta kamera oqimidagi QR o‘qiladi va kamera darhol o‘chadi", async ({ baseURL }) => {
  test.setTimeout(90_000);
  // 1) QR rasmidan MJPEG kadr tayyorlash (brauzer canvas orqali)
  const helper = await chromium.launch({ channel: "chrome" });
  const hp = await helper.newPage();
  const png = (await QRCode.toBuffer("http://192.0.2.44/kamera-sinov", { width: 480, margin: 4 })).toString("base64");
  const jpegB64 = await hp.evaluate(async (b64) => {
    const img = new Image();
    img.src = `data:image/png;base64,${b64}`;
    await img.decode();
    const c = document.createElement("canvas");
    c.width = 640;
    c.height = 480;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, 640, 480);
    ctx.drawImage(img, 80, 0, 480, 480);
    return c.toDataURL("image/jpeg", 0.95).split(",")[1];
  }, png);
  await helper.close();
  const frame = Buffer.from(jpegB64, "base64");
  const mjpeg = path.join(ROOT, "test-results", "qr-kamera.mjpeg");
  writeFileSync(mjpeg, Buffer.concat(Array.from({ length: 30 }, () => frame)));

  // 2) Soxta kamera bilan brauzer
  const browser = await chromium.launch({ channel: "chrome", args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", `--use-file-for-fake-video-capture=${mjpeg}`] });
  const ctx = await browser.newContext({ baseURL, permissions: ["camera"] });
  const page = await ctx.newPage();
  const foreign = watchForeign(page);
  await page.goto("/tekshiruv?tab=havola");
  await page.getByTestId("mode-camera").click();
  await page.getByTestId("camera-start").click();
  await expect(page.getByTestId("raw-content")).toHaveText("http://192.0.2.44/kamera-sinov", { timeout: 30_000 });
  await expect(page.getByTestId("qr-camera")).toHaveCount(0);
  await expect(page.locator('[data-rule="url-ip"]')).toBeVisible();
  // Kamera kuzatuvchisi qolmagan: barcha <video> elementlarida oqim yo'q
  expect(await page.evaluate(() => [...document.querySelectorAll("video")].every((v) => !v.srcObject))).toBe(true);
  expect(foreign).toEqual([]);
  await browser.close();
});

test("S07 klaviatura, birinchi ekran va responsive (uzun havola, qorong‘i rejim)", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto("/tekshiruv?tab=havola");
  const btn = await page.getByTestId("url-check").boundingBox();
  expect(btn && btn.y + btn.height).toBeLessThanOrEqual(768);
  await page.getByTestId("url-input").focus();
  await page.keyboard.type("https://example.com/");
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("result")).toHaveAttribute("data-overall", "no_known_signals");
  await expect(page.getByTestId("result-headline")).toHaveText("Jiddiy xavf belgisi topilmadi");
  const long = `https://${"juda-uzun-subdomen.".repeat(6)}example.test/${"yol/".repeat(40)}?token=${SECRET}`;
  for (const theme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme: theme });
    for (const width of [320, 375, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/tekshiruv?tab=havola");
      await scanUrl(page, long);
      await expectNoHorizontalOverflow(page, `havola@${width}/${theme}`);
      const cta = await page.getByTestId("url-check").boundingBox();
      expect(Math.round(cta?.height ?? 0)).toBeGreaterThanOrEqual(44);
    }
  }
});
