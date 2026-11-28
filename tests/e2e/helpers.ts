import { type Page, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import path from "node:path";

export const ROOT = path.resolve(__dirname, "../..");
export const DEMO_PNG = path.join(ROOT, "public/demo/namuna-qr.png");
export const pngBuffer = () => readFileSync(DEMO_PNG);

/** Holat formasini NAMUNA bilan to'ldirib, ishni saqlaydi va uning ID sini qaytaradi. */
export async function createDemoCase(page: Page, slug = "mahsulot-kelmadi"): Promise<string> {
  await page.goto(`/holatlar/${slug}`);
  await page.getByTestId("scenario-demo").click();
  await page.getByTestId("scenario-submit").click();
  await expect(page.getByTestId("scenario-outcome")).toBeVisible();
  await page.getByTestId("scenario-save").click();
  await page.waitForURL(/\/dalillar\/case_/);
  await expect(page.getByTestId("case-title")).toBeVisible();
  return page.url().split("/dalillar/")[1].split("?")[0];
}

/** Gorizontal siljish (overflow) yo'qligini tekshiradi. */
export async function expectNoHorizontalOverflow(page: Page, label: string): Promise<void> {
  const { scroll, inner } = await page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, inner: window.innerWidth }));
  expect(scroll, `${label}: scrollWidth ${scroll} > innerWidth ${inner}`).toBeLessThanOrEqual(inner + 1);
}

/** Konsol xatolari va sahifa istisnolarini yig'adi. */
export function collectErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(`console: ${m.text()}`);
  });
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  return errors;
}

export async function textOfPdf(bytes: Uint8Array): Promise<{ text: string; pages: number }> {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const pdf = await pdfjs.getDocument({ data: bytes, useSystemFonts: false }).promise;
  let text = "";
  for (let i = 1; i <= pdf.numPages; i += 1) {
    const content = await (await pdf.getPage(i)).getTextContent();
    text += content.items.map((it) => ("str" in it ? it.str : "")).join(" ") + "\n";
  }
  return { text, pages: pdf.numPages };
}
