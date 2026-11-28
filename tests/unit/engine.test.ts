import { describe, expect, it } from "vitest";
import { DEFAULT_RULES } from "@/data/default-rules";
import { DEFAULT_LAB_TESTS } from "@/data/default-content";
import { analyzeText, normalizeText, transliterate } from "@/lib/rules/engine";
import { analyzeQrContent, analyzeUrl, looksLikeUrl, parseUrlSafe } from "@/lib/rules/url";
import { runLabTest } from "@/lib/rules/lab";
import type { RiskRule } from "@/types/domain";

describe("matn normalizatsiyasi", () => {
  it("apostroflarni birxillashtiradi", () => {
    expect(normalizeText("Oʻzbek TO‘LOV ma’lumot")).toBe("o'zbek to'lov ma'lumot");
  });
  it("o'zbek kirillini lotinga o'giradi", () => {
    expect(transliterate("тасдиқлаш кодини юборинг")).toBe("tasdiqlash kodini yuboring");
  });
});

describe("laboratoriya namunalari (admin test-lab bilan bir xil dvigatel)", () => {
  for (const test of DEFAULT_LAB_TESTS) {
    it(test.title, () => {
      const outcome = runLabTest(test, DEFAULT_RULES);
      expect(outcome.reasons).toEqual([]);
      expect(outcome.pass).toBe(true);
    });
  }
});

describe("analyzeText", () => {
  it("belgi topilmasa 'xavfsiz' demaydi, cheklovni aytadi", () => {
    const r = analyzeText("Salom, ishlar yaxshimi?", DEFAULT_RULES);
    expect(r.state).toBe("no-findings");
    expect(r.limitations.join(" ")).toContain("kafolati emas");
  });
  it("foiz yoki ehtimol qaytarmaydi", () => {
    const r = analyzeText("SMS kodni ayting, zudlik bilan", DEFAULT_RULES);
    expect(r.level).toBe("high");
    expect(JSON.stringify(r)).not.toMatch(/\d+\s?%/);
  });
  it("o'chirilgan qoida natijani o'zgartiradi", () => {
    const off = DEFAULT_RULES.map((x) => (x.id === "otp-code" ? { ...x, enabled: false } : x));
    const r = analyzeText("tasdiqlash kodi kerak", off);
    expect(r.findings.some((f) => f.ruleId === "otp-code")).toBe(false);
  });
  it("noto'g'ri regex qoidasi dvigatelni yiqitmaydi", () => {
    const bad: RiskRule = { ...DEFAULT_RULES[0], id: "bad", title: "Buzuq qoida", matcherType: "regex", patterns: ["(unclosed", "(a+)+"] };
    const r = analyzeText("SMS kodni ayting", [bad, ...DEFAULT_RULES]);
    expect(r.state).toBe("findings");
    expect(r.limitations.join(" ")).toContain("Buzuq qoida");
  });
  it("holatga bog'langan qoida boshqa holatda ishlamaydi", () => {
    const r = analyzeText("pul o'tkazdim, chekni yubordim", DEFAULT_RULES, { scenarioId: "sc-10" });
    expect(r.findings.some((f) => f.ruleId === "fake-payment-claim")).toBe(false);
    const r2 = analyzeText("pul o'tkazdim, chekni yubordim", DEFAULT_RULES, { scenarioId: "sc-01" });
    expect(r2.findings.some((f) => f.ruleId === "fake-payment-claim")).toBe(true);
  });
  it("HTML matnni oddiy matn sifatida qaytaradi", () => {
    const r = analyzeText("<script>alert(1)</script> parol yuboring", DEFAULT_RULES);
    expect(r.findings[0].snippet).toContain("<script>");
  });
});

describe("havola tahlili", () => {
  it("havolani taniydi va tarkibiy qismlarga ajratadi", () => {
    expect(looksLikeUrl("example.com/path")).toBe(true);
    expect(looksLikeUrl("oddiy matn")).toBe(false);
    expect(parseUrlSafe("https://a.b.example.com:8080/x?y=1")?.hostname).toBe("a.b.example.com");
  });
  it("@ belgili manzilni yuqori xavf belgisi deb ko'rsatadi", () => {
    const r = analyzeUrl("https://bank.uz@192.0.2.5/kirish", DEFAULT_RULES);
    expect(r.findings.map((f) => f.ruleId)).toEqual(expect.arrayContaining(["url-userinfo", "url-ip"]));
  });
  it(".apk fayliga havolani belgilaydi", () => {
    const r = analyzeUrl("https://example.com/files/ilova.apk", DEFAULT_RULES);
    expect(r.findings.map((f) => f.ruleId)).toContain("url-file");
  });
  it("obro' tekshirilmaganini doim aytadi", () => {
    const r = analyzeUrl("https://example.com", DEFAULT_RULES);
    expect(r.details.some((d) => d.value.includes("tasdiqlanmagan"))).toBe(true);
    expect(r.limitations.join(" ")).toContain("so‘rov yuborilmadi");
  });
  it("QR ichidagi oddiy matnni havola deb belgilamaydi", () => {
    const r = analyzeQrContent("WIFI: mehmon tarmog'i", DEFAULT_RULES);
    expect(r.details[0]).toEqual({ label: "Tur", value: "Matn" });
  });
});
