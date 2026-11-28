import { describe, expect, it } from "vitest";
import { compareLabel, compareReceipt, compareRows, type BankFields, type ReceiptFields } from "@/lib/receipt/compare";
import { analyzeQrContent, analyzeUrl, classifyQr } from "@/lib/rules/url";
import { fitInto, complaintFileName } from "@/lib/export/pdf";
import { csvCell, toCsv } from "@/lib/export/csv";
import { DEFAULT_RULES } from "@/data/default-rules";
import type { RiskRule } from "@/types/domain";

const RULES = DEFAULT_RULES as RiskRule[];
const R = (amount: string, extra: Partial<ReceiptFields> = {}): ReceiptFields => ({ amount, dateTime: "", txId: "", recipient: "", sender: "", note: "", ...extra });
const B = (seen: BankFields["seen"], amount = "", extra: Partial<BankFields> = {}): BankFields => ({ seen, amount, dateTime: "", note: "", orderId: "", ...extra });

describe("V6 P0: chek solishtiruvi", () => {
  it("250000 / 250000 → mos", () => {
    const res = compareReceipt(R("250000"), B("yes", "250 000"));
    expect(res.compare).toBe("MATCH");
    expect(compareLabel(res.compare)).toBe("Qo‘lda kiritilgan ma’lumotlar mos");
    expect(compareRows(R("250000"), B("yes", "250 000"))[0].status).toBe("ok");
  });
  it("250000 / 150000 → farq 100 000 UZS", () => {
    const res = compareReceipt(R("250000"), B("yes", "150000"));
    expect(res.compare).toBe("MISMATCH");
    const row = compareRows(R("250000"), B("yes", "150000"))[0];
    expect(row.status).toBe("diff");
    expect(row.note).toBe("Farq: 100 000 UZS");
    expect(res.findings[0].reason).toContain("Farq: 100 000 UZS");
  });
  it("bank bo‘sh → ma’lumot yetmaydi", () => {
    const res = compareReceipt(R("250000"), B("yes", ""));
    expect(res.compare).toBe("UNKNOWN");
    expect(compareLabel(res.compare)).toBe("Tekshirish uchun ma’lumot yetmaydi");
    expect(compareRows(R("250000"), B("unchecked"))[0].status).toBe("none");
  });
  it("kirim yo‘q → farq", () => {
    expect(compareReceipt(R("250000"), B("no")).compare).toBe("MISMATCH");
  });
  it("0 summa qabul qilinmaydi", () => {
    expect(compareReceipt(R("0"), B("yes", "0")).compare).toBe("UNKNOWN");
  });
  it("vaqt bo‘sh bo‘lsa vaqt qatori solishtirilmaydi (oldin NaN xatosi bor edi)", () => {
    const rows = compareRows(R("1000", { dateTime: "2026-11-20T14:05" }), B("yes", "1000"));
    expect(rows[1].status).toBe("none");
  });
  it("tranzaksiya ID farqi", () => {
    const rows = compareRows(R("1000", { txId: "A1" }), B("yes", "1000", { orderId: "B2" }));
    expect(rows[2].status).toBe("diff");
  });
});

describe("V6: xavfli sxemalar va QR turlari", () => {
  for (const raw of ["javascript:alert(1)", "data:text/html;base64,PHNjcmlwdD4=", "file:///C:/Windows/system32", "chrome://settings"]) {
    it(`${raw.split(":")[0]}: rad etiladi va tushuntiriladi`, () => {
      const res = analyzeUrl(raw, RULES);
      expect(res.findings.some((f) => f.ruleId === "url-dangerous-scheme")).toBe(true);
    });
  }
  it("QR turlari aniqlanadi", () => {
    expect(classifyQr("tel:+998901234567").kind).toBe("tel");
    expect(classifyQr("WIFI:T:WPA;S:Kafe;P:12345678;;").kind).toBe("wifi");
    expect(classifyQr("mailto:info@example.com").kind).toBe("email");
    expect(classifyQr("https://example.com/").kind).toBe("url");
    expect(classifyQr("Stol raqami 12").kind).toBe("text");
  });
  it("QR ichidagi javascript: ham xavfli sxema", () => {
    expect(analyzeQrContent("javascript:alert(1)", RULES).findings[0]?.ruleId).toBe("url-dangerous-scheme");
  });
});

describe("V6: PDF ilova rasmi sahifaga sig‘adi", () => {
  const W = 538;
  const H = 700;
  it.each([
    [4032, 3024],
    [3024, 4032],
    [1080, 4200],
    [800, 800],
    [100, 60],
  ])("%ix%i", (w, h) => {
    const f = fitInto(w, h, W, H);
    expect(f.width).toBeLessThanOrEqual(W + 0.001);
    expect(f.height).toBeLessThanOrEqual(H + 0.001);
    expect(Math.abs(f.width / f.height - w / h)).toBeLessThan(0.001);
  });
  it("kichik rasm kattalashtirilmaydi", () => {
    expect(fitInto(100, 60, W, H)).toEqual({ width: 100, height: 60 });
  });
  it("fayl nomi", () => {
    expect(complaintFileName("2026-11-28T10:00:00Z")).toBe("DalilBox_Murojaat_2026-11-28.pdf");
  });
});

describe("V6: audit CSV", () => {
  it("formula injection zararsizlantiriladi", () => {
    expect(csvCell("=HYPERLINK(1)")).toBe(`"'=HYPERLINK(1)"`);
    expect(csvCell('a "b"')).toBe(`"a ""b"""`);
  });
  it("BOM va CRLF", () => {
    const out = toCsv(["A"], [["x"], ["y"]]);
    expect(out.startsWith("\uFEFF")).toBe(true);
    expect(out.split("\r\n")).toHaveLength(3);
  });
});

describe("V6 T014–T015: lokal qoidalar turli yozuvlarda", async () => {
  const { analyzeText } = await import("@/lib/rules/engine");
  it("o‘zbek lotin: SMS kod so‘rash", () => {
    expect(analyzeText("Hurmatli mijoz, kartangiz bloklandi. SMS kodni ayting.", RULES).state).toBe("findings");
  });
  it("o‘zbek kirill: SMS код", () => {
    expect(analyzeText("Ҳурматли мижоз, картангиз блокланди. СМС кодни айтинг.", RULES).state).toBe("findings");
  });
  it("rus tili: код из СМС", () => {
    const r = analyzeText("Здравствуйте, ваша карта заблокирована. Сообщите код из СМС.", RULES);
    expect(r.state).toBe("findings");
  });
  it("oddiy xabar: «xavfsiz» demaydi", () => {
    const r = analyzeText("Salom, buyurtmangiz ertaga yetkaziladi.", RULES);
    expect(r.state).toBe("no-findings");
    expect(JSON.stringify(r)).not.toMatch(/xavfsiz(dir)?\b(?! kafolati)/i);
  });
});
