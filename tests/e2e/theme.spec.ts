import { expect, test } from "@playwright/test";
import path from "node:path";
import { ROOT, collectErrors } from "./helpers";

// V6 palitrasi: --color-bg #f6f7fb (yorug‘), #0d1324 (qorong‘i)
const DARK_BG = "rgb(13, 19, 36)";
const LIGHT_BG = "rgb(246, 247, 251)";
const bodyBg = (page: import("@playwright/test").Page) => page.evaluate(() => getComputedStyle(document.body).backgroundColor);

test("M01 «Avtomatik» qurilma sozlamasiga ergashadi va u o‘zgarsa darhol almashadi", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  const html = page.locator("html");
  await expect(html).toHaveAttribute("data-theme-mode", "system");
  await expect(html).toHaveAttribute("data-theme", "light");
  await page.getByTestId("prefs-toggle").click();
  await expect(page.getByTestId("prefs-system")).toHaveAttribute("aria-checked", "true");
  await page.keyboard.press("Escape");
  expect(await bodyBg(page)).toBe(LIGHT_BG);

  await page.emulateMedia({ colorScheme: "dark" });
  await expect(html).toHaveAttribute("data-theme", "dark");
  await expect.poll(() => bodyBg(page)).toBe(DARK_BG);
  await page.getByTestId("prefs-toggle").click();
  await expect(page.getByTestId("prefs-system")).toContainText("hozir qorong‘i");
});

test("M02 tanlov saqlanadi, JavaScript'dan oldin qo‘llanadi, ochiq sayt va admin uchun umumiy", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  await page.getByTestId("prefs-toggle").click();
  await page.getByTestId("prefs-dark").click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  expect(await page.evaluate(() => localStorage.getItem("dalilbox:theme"))).toBe("dark");

  // React bundle'lari yuklanmasa ham mavzu qorong'i bo'lishi kerak: demak <head> dagi skript uni chizishdan oldin qo'ygan.
  await page.route("**/_next/static/chunks/**/*.js", (r) => r.abort());
  await page.goto("/holatlar", { waitUntil: "domcontentloaded" });
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.unroute("**/_next/static/chunks/**/*.js");

  await page.goto("/admin");
  await page.getByTestId("prefs-admin-toggle").click();
  await expect(page.getByTestId("prefs-admin-dark")).toHaveAttribute("aria-checked", "true");
  expect(await bodyBg(page)).toBe(DARK_BG);
  await page.getByTestId("prefs-admin-light").click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");

  // Qurilma qorong'i bo'lsa ham «Yorug'» tanlovi ustun turadi.
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.getByTestId("prefs-toggle").click();
  await expect(page.getByTestId("prefs-light")).toHaveAttribute("aria-checked", "true");
  await page.getByTestId("prefs-system").click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  expect(await page.evaluate(() => localStorage.getItem("dalilbox:theme"))).toBeNull();
});

test("M03 mobil menyu va admin sozlamalaridagi tanlagich", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto("/");
  await expect(page.getByTestId("prefs-toggle")).toBeHidden();
  await page.getByTestId("menu-toggle").click();
  await page.getByTestId("theme-mobile-dark").click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.getByTestId("mobile-menu")).toBeVisible();

  await page.goto("/admin");
  await page.getByTestId("admin-menu-toggle").click();
  await expect(page.getByTestId("theme-admin-mobile-dark")).toHaveAttribute("aria-checked", "true");
  await page.getByTestId("theme-admin-mobile-light").click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");

  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/admin/sozlamalar");
  await expect(page.getByTestId("theme-settings-light")).toHaveAttribute("aria-checked", "true");
  await page.getByTestId("theme-settings-dark").click();
  await page.getByTestId("prefs-admin-toggle").click();
  await expect(page.getByTestId("prefs-admin-dark")).toHaveAttribute("aria-checked", "true");
  await page.keyboard.press("Escape");
  await page.getByTestId("theme-settings-system").click();
  await expect(page.locator("html")).toHaveAttribute("data-theme-mode", "system");
});

test("M04 chop etishda hujjat har doim yorug‘", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("dalilbox:theme", "dark"));
  await page.goto("/maxfiylik");
  expect(await bodyBg(page)).toBe(DARK_BG);
  await page.emulateMedia({ media: "print" });
  expect(await bodyBg(page)).toBe("rgb(255, 255, 255)");
  expect(await page.evaluate(() => getComputedStyle(document.body).color)).toBe("rgb(16, 22, 45)");
});

test("M05 qorong‘i rejimda: siljish yo‘q, konsol xatosi yo‘q, skrinshotlar", async ({ page }) => {
  test.setTimeout(240_000);
  const errors = collectErrors(page);
  await page.addInitScript(() => localStorage.setItem("dalilbox:theme", "dark"));
  const routes = ["/", "/tekshiruv", "/tekshiruv?tab=xabar", "/holatlar", "/holatlar/mahsulot-kelmadi", "/dalillar", "/dalillar/yangi", "/murojaat", "/qollanma", "/manbalar", "/maxfiylik", "/biz-haqimizda", "/admin", "/admin/qoidalar", "/admin/test-lab", "/admin/integratsiyalar", "/admin/sozlamalar", "/admin/audit"];
  const problems: string[] = [];
  for (const width of [320, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const route of routes) {
      await page.goto(route);
      await page.waitForLoadState("networkidle");
      if ((await page.locator("html").getAttribute("data-theme")) !== "dark") problems.push(`${route}@${width}: qorong‘i emas`);
      const { scroll, inner } = await page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, inner: window.innerWidth }));
      if (scroll > inner + 1) problems.push(`${route}@${width}: ${scroll} > ${inner}`);
    }
  }
  expect(problems).toEqual([]);
  expect(errors).toEqual([]);

  const dir = path.join(ROOT, "docs/evidence/screenshots");
  await page.setViewportSize({ width: 1440, height: 900 });
  for (const [route, name] of [
    ["/", "bosh-sahifa"],
    ["/holatlar", "holatlar"],
    ["/admin", "admin-dashboard"],
  ] as const) {
    await page.goto(route);
    await page.waitForLoadState("networkidle");
    await page.screenshot({ path: path.join(dir, `dark-${name}-1440.png`) });
  }
  await page.goto("/tekshiruv?tab=xabar");
  await page.getByTestId("msg-demo").selectOption({ label: "Soxta «bank xodimi»" });
  await page.getByTestId("msg-check").click();
  await page.getByTestId("result").scrollIntoViewIfNeeded();
  await page.screenshot({ path: path.join(dir, "dark-xabar-natija-1440.png") });
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/tekshiruv?tab=chek");
  await page.waitForLoadState("networkidle");
  await page.screenshot({ path: path.join(dir, "dark-tekshiruv-chek-375.png") });
});
