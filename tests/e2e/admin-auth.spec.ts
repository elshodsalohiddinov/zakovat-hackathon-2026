import { expect, test } from "@playwright/test";

test("admin login talab qiladi, noto‘g‘ri parolni rad etadi va logout ishlaydi", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, storageState: { cookies: [], origins: [] } });
  const page = await context.newPage();

  await page.goto("/admin/sozlamalar");
  await expect(page).toHaveURL(/\/admin\/login\?next=%2Fadmin%2Fsozlamalar/);
  await expect(page.getByRole("heading", { name: "Admin panelga kirish" })).toBeVisible();

  await page.getByLabel("Login").fill("e2e-admin");
  await page.locator("#admin-password").fill("wrong-password");
  await page.getByTestId("admin-login-submit").click();
  await expect(page.getByTestId("admin-login-form").getByRole("alert")).toContainText("Login yoki parol noto‘g‘ri");

  await page.locator("#admin-password").fill("e2e-admin-password");
  await page.getByTestId("admin-login-submit").click();
  await expect(page).toHaveURL(/\/admin\/sozlamalar$/);
  await page.getByTestId("admin-logout").click();
  await expect(page).toHaveURL(/\/admin\/login/);
  await context.close();
});
