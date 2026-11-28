import { describe, expect, it } from "vitest";
import { type BankFields, type ReceiptFields, compareReceipt, formatAmount, parseAmount } from "@/lib/receipt/compare";

const receipt = (p: Partial<ReceiptFields> = {}): ReceiptFields => ({ amount: "250 000", dateTime: "2026-11-20T14:05", txId: "", recipient: "", sender: "", note: "", ...p });
const bank = (p: Partial<BankFields> = {}): BankFields => ({ seen: "yes", amount: "250000", dateTime: "2026-11-20T14:06", note: "", orderId: "", ...p });

describe("parseAmount", () => {
  it.each([
    ["250 000", 250000],
    ["1,250,000.50", 1250000.5],
    ["1.250.000", 1250000],
    ["1250000,5", 1250000.5],
    ["85000 so'm", 85000],
  ])("%s -> %d", (raw, expected) => expect(parseAmount(raw)).toBe(expected));
  it.each(["", "abc", "-5", "0", "12a"])("noto'g'ri: %s", (raw) => expect(Number.isNaN(parseAmount(raw))).toBe(true));
  it("formatlaydi", () => expect(formatAmount(1250000)).toBe("1 250 000"));
});

describe("compareReceipt", () => {
  it("mos ma'lumotlar -> MATCH, lekin bank tasdig'i emasligi aytiladi", () => {
    const r = compareReceipt(receipt(), bank());
    expect(r.compare).toBe("MATCH");
    expect(r.limitations.join(" ")).toContain("bankdan olingan tasdiq emas");
  });
  it("summa farqi -> MISMATCH", () => {
    const r = compareReceipt(receipt(), bank({ amount: "25 000" }));
    expect(r.compare).toBe("MISMATCH");
    expect(r.findings[0].ruleId).toBe("receipt-amount");
  });
  it("bank tekshirilmagan -> UNKNOWN", () => {
    expect(compareReceipt(receipt(), bank({ seen: "unchecked" })).compare).toBe("UNKNOWN");
  });
  it("bankda kirim ko'rilmagan -> MISMATCH (yuqori)", () => {
    const r = compareReceipt(receipt(), bank({ seen: "no" }));
    expect(r.compare).toBe("MISMATCH");
    expect(r.level).toBe("high");
  });
  it("summa kiritilmagan -> UNKNOWN", () => {
    expect(compareReceipt(receipt({ amount: "" }), bank()).compare).toBe("UNKNOWN");
  });
  it("bir kundan ortiq vaqt farqi -> MISMATCH", () => {
    expect(compareReceipt(receipt(), bank({ dateTime: "2026-11-23T10:00" })).compare).toBe("MISMATCH");
  });
  it("ID farqi -> MISMATCH", () => {
    expect(compareReceipt(receipt({ txId: "A-1" }), bank({ orderId: "B-2" })).compare).toBe("MISMATCH");
  });
  it("hech qachon 'tasdiqlandi' demaydi", () => {
    const text = JSON.stringify(compareReceipt(receipt(), bank()));
    expect(text).not.toMatch(/bank tasdiqladi|100%/i);
  });
});
