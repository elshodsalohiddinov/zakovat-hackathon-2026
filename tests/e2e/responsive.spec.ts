import { expect, test } from "@playwright/test";
import path from "node:path";
import { ROOT, createDemoCase, expectNoHorizontalOverflow } from "./helpers";

const WIDTHS = [320, 360, 375, 390, 430, 768, 1024, 1280, 1440];
const ROUTES = ["/", "/tekshiruv", "/tekshiruv?tab=havola", "/tekshiruv?tab=xabar", "/holatlar", "/holatlar/mahsulot-kelmadi", "/holatlar/soxta-chek", "/dalillar", "/dalillar/yangi", "/murojaat", "/qollanma", "/manbalar", "/maxfiylik", "/biz-haqimizda", "/admin", "/admin/qoidalar", "/admin/holatlar", "/admin/test-lab", "/admin/integratsiyalar", "/admin/sozlamalar"];

test("Q01–Q02 barcha kengliklarda gorizontal siljish yo‘q", async ({ page }) => {
  test.setTimeout(300_000);
  const problems: string[] = [];
  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 900 });
    for (const route of ROUTES) {
      await page.goto(route);
      await page.waitForLoadState("networkidle");
      const { scroll, inner } = await page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, inner: window.innerWidth }));
      if (scroll > inner + 1) problems.push(`${route} @${width}px: ${scroll} > ${inner}`);
    }
  }
  expect(problems).toEqual([]);
});

test("Q01 ish sahifasi va dialog telefon ekraniga sig‘adi", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await createDemoCase(page);
  await expectNoHorizontalOverflow(page, "case@320");
  await page.getByTestId("case-actions").click();
  await page.getByTestId("case-delete-open").click();
  const box = await page.getByTestId("confirm-dialog").boundingBox();
  expect(box).not.toBeNull();
  expect(box!.x).toBeGreaterThanOrEqual(0);
  expect(box!.x + box!.width).toBeLessThanOrEqual(320);
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("confirm-dialog")).toBeHidden();
});

test("Q03 klaviatura: skip-link, fokus va mobil tugmalar o‘lchami", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "Asosiy mazmunga o‘tish" });
  await expect(skip).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#main$/);

  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto("/tekshiruv");
  const small: string[] = [];
  for (const b of await page.locator("main button:visible").all()) {
    const box = await b.boundingBox();
    if (box && box.height < 36) small.push(`${(await b.innerText()).slice(0, 30)} (${Math.round(box.height)}px)`);
  }
  expect(small).toEqual([]);
});

test("Q01 skrinshotlar (375px va 1440px)", async ({ page }) => {
  test.setTimeout(180_000);
  const dir = path.join(ROOT, "docs/evidence/screenshots");
  const shots: [string, string][] = [
    ["/", "bosh-sahifa"],
    ["/tekshiruv?tab=chek", "tekshiruv-chek"],
    ["/holatlar", "holatlar"],
    ["/admin", "admin-dashboard"],
  ];
  for (const width of [375, 1440]) {
    await page.setViewportSize({ width, height: width === 375 ? 812 : 900 });
    for (const [route, name] of shots) {
      await page.goto(route);
      await page.waitForLoadState("networkidle");
      await page.screenshot({ path: path.join(dir, `${name}-${width}.png`), fullPage: width === 1440 ? false : true });
    }
  }
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/tekshiruv?tab=xabar");
  await page.getByTestId("msg-demo").selectOption({ label: "Soxta «bank xodimi»" });
  await page.getByTestId("msg-check").click();
  await page.getByTestId("result").scrollIntoViewIfNeeded();
  await page.screenshot({ path: path.join(dir, "xabar-natija-1440.png"), fullPage: true });
  const id = await createDemoCase(page);
  await page.goto(`/dalillar/${id}?tab=voqealar`);
  await page.screenshot({ path: path.join(dir, "ish-voqealar-1440.png") });
});
