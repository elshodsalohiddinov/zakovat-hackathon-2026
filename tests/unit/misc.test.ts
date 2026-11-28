import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { PDFDocument } from "pdf-lib";
import { buildPdf } from "@/lib/export/pdf";
import { findUnknownPlaceholders, renderTemplate } from "@/lib/export/template";
import { BACKUP_APP, parseBackup } from "@/lib/db/backup-schema";
import { compileSafeRegex, sanitizeText, sniffBytes, validateFileMeta } from "@/lib/security/sanitize";
import { DEFAULT_SCENARIOS } from "@/data/default-scenarios";
import { DEFAULT_TEMPLATES } from "@/data/default-content";
import { SCENARIO_FORMS } from "@/data/scenario-forms";

const font = (name: string) => readFileSync(path.resolve(__dirname, "../../public/fonts", name));

describe("shablon", () => {
  it("faqat ruxsat etilgan o'rinbosarlarni almashtiradi", () => {
    const r = renderTemplate("Kimga: {{recipient}} {{evil}} {{senderName}}", { recipient: "Do‘kon", senderName: "" });
    expect(r.text).toBe("Kimga: Do‘kon {{evil}} [kiritilmagan]");
    expect(r.unknown).toEqual(["evil"]);
    expect(r.empty).toEqual(["senderName"]);
  });
  it("qo'yilgan matn ichidagi o'rinbosar qayta ishlanmaydi", () => {
    const r = renderTemplate("{{caseTitle}}", { caseTitle: "{{recipient}}", recipient: "X" });
    expect(r.text).toBe("{{recipient}}");
  });
  it("boshlang'ich shablonlarda noma'lum o'rinbosar yo'q", () => {
    for (const t of DEFAULT_TEMPLATES) expect(findUnknownPlaceholders(t.body)).toEqual([]);
  });
});

describe("PDF", () => {
  it("o'zbek lotin va kirill matni bilan ko'p sahifali A4 PDF yaratadi", async () => {
    const body = Array.from({ length: 120 }, (_, i) => `${i + 1}. Oʻzbekiston, to‘lov, g‘ilof, ma’lumot — Ўзбекистон, тўлов, ғилоф, ҳисоб.`).join("\n");
    const bytes = await buildPdf({ title: "Murojaat qoralamasi — sinov", body, regularFont: font("DejaVuSans.ttf"), boldFont: font("DejaVuSans-Bold.ttf"), watermark: "NAMUNA", footer: "DalilBox" });
    expect(new TextDecoder().decode(bytes.slice(0, 5))).toBe("%PDF-");
    const doc = await PDFDocument.load(bytes);
    expect(doc.getPageCount()).toBeGreaterThan(2);
    const { width, height } = doc.getPage(0).getSize();
    expect(Math.round(width)).toBe(595);
    expect(Math.round(height)).toBe(842);
  });
  it("PDF matnini qayta o'qiganda o'zbekcha harflar saqlanadi", async () => {
    const bytes = await buildPdf({ title: "Sinov", body: "Oʻzbekcha: to‘lov g‘ilof ma’lumot. Кирилл: тўлов ғилоф ҳисоб қарор.", regularFont: font("DejaVuSans.ttf"), boldFont: font("DejaVuSans-Bold.ttf") });
    const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
    const pdf = await pdfjs.getDocument({ data: new Uint8Array(bytes), useSystemFonts: false }).promise;
    const page = await pdf.getPage(1);
    const content = await page.getTextContent();
    const text = content.items.map((it) => ("str" in it ? it.str : "")).join(" ");
    expect(text).toContain("to‘lov g‘ilof ma’lumot");
    expect(text).toContain("тўлов ғилоф ҳисоб қарор");
    expect(text).toContain("Sahifa 1 / 1");
  });
});

describe("zaxira nusxa tekshiruvi", () => {
  const valid = { app: BACKUP_APP, schemaVersion: 1, exportedAt: "2026-11-28T00:00:00Z", scope: "cases", cases: [], attachments: [], drafts: [] };
  it("to'g'ri faylni qabul qiladi", () => expect(parseBackup(JSON.stringify(valid)).ok).toBe(true));
  it("buzilgan JSONni rad etadi", () => expect(parseBackup("{oops")).toEqual({ ok: false, error: "Fayl JSON formatida emas yoki buzilgan." }));
  it("begona faylni rad etadi", () => expect(parseBackup('{"app":"boshqa"}').ok).toBe(false));
  it("yangiroq versiyani rad etadi", () => {
    const r = parseBackup(JSON.stringify({ ...valid, schemaVersion: 99 }));
    expect(r.ok).toBe(false);
  });
  it("noto'g'ri tuzilishni sababi bilan rad etadi", () => {
    const r = parseBackup(JSON.stringify({ ...valid, cases: [{ id: "x" }] }));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toContain("tuzilishi noto‘g‘ri");
  });
  it("egasiz dalil faylini rad etadi", () => {
    const att = { id: "a1", caseId: "yoq", fileName: "a.png", displaySafeName: "a.png", mimeType: "image/png", bytes: 1, createdAt: "x", dataBase64: "AA==" };
    expect(parseBackup(JSON.stringify({ ...valid, attachments: [att] })).ok).toBe(false);
  });
});

describe("xavfsizlik yordamchilari", () => {
  it("boshqaruv belgilarini olib tashlaydi va uzunlikni cheklaydi", () => {
    expect(sanitizeText("a\u0000b\u0007c", 10)).toBe("abc");
    expect(sanitizeText("x".repeat(50), 10)).toHaveLength(10);
    expect(sanitizeText(42)).toBe("");
  });
  it("fayl turini tekshiradi", () => {
    expect(validateFileMeta("chek.png", "image/png", 1000)).toBeNull();
    expect(validateFileMeta("virus.exe", "application/octet-stream", 1000)).not.toBeNull();
    expect(validateFileMeta("katta.png", "image/png", 99 * 1024 * 1024)).toContain("katta");
    expect(sniffBytes(new Uint8Array([0x89, 0x50, 0x4e, 0x47]))).toBe("image/png");
    expect(sniffBytes(new Uint8Array([0x4d, 0x5a, 0x00, 0x00]))).toBeNull();
  });
  it("xavfli regexni rad etadi", () => {
    expect(compileSafeRegex("(a+)+").ok).toBe(false);
    expect(compileSafeRegex("(").ok).toBe(false);
    expect(compileSafeRegex("kod\\s+\\d+").ok).toBe(true);
  });
});

describe("holatlar katalogi", () => {
  it("10 ta noyob holat bor va har biriga kiritish yo'li belgilangan", () => {
    expect(DEFAULT_SCENARIOS).toHaveLength(10);
    expect(new Set(DEFAULT_SCENARIOS.map((s) => s.slug)).size).toBe(10);
    for (const s of DEFAULT_SCENARIOS) {
      expect(s.descriptionUz.length).toBeLessThanOrEqual(180);
      expect(s.evidenceChecklist.length).toBeGreaterThan(0);
      if (s.checkKind === "form") expect(SCENARIO_FORMS[s.slug]?.length ?? 0).toBeGreaterThan(0);
    }
  });
});
