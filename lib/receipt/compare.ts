import type { AnalysisResult, CompareOutcome, Finding } from "@/types/domain";
import { ENGINE_VERSION } from "@/lib/rules/engine";

export const LIMITATION_BANK =
  "Bu bankdan olingan tasdiq emas. Pul tushganini bankning haqiqiy ilovasidan tekshirmasdan mahsulot topshirmang.";

export interface ReceiptFields {
  amount: string;
  dateTime: string;
  txId: string;
  recipient: string;
  sender: string;
  note: string;
}

export type BankSeen = "yes" | "no" | "unchecked";

export interface BankFields {
  seen: BankSeen;
  amount: string;
  dateTime: string;
  note: string;
  orderId: string;
}

/** "1 250 000", "1,250,000.50", "1250000,5" kabi yozuvlarni songa aylantiradi. Xato bo'lsa NaN. */
export function parseAmount(raw: string): number {
  let s = (raw ?? "").replace(/[\s ']/g, "").replace(/(so['‘’`]?m|uzs|сум|сўм)$/i, "");
  if (!s || !/^[\d.,]+$/.test(s)) return NaN;
  const lastDot = s.lastIndexOf(".");
  const lastComma = s.lastIndexOf(",");
  if (lastDot >= 0 && lastComma >= 0) {
    const dec = lastDot > lastComma ? "." : ",";
    const thou = dec === "." ? "," : ".";
    s = s.split(thou).join("").replace(dec, ".");
  } else {
    const sep = lastDot >= 0 ? "." : lastComma >= 0 ? "," : "";
    if (sep) {
      const parts = s.split(sep);
      const isDecimal = parts.length === 2 && parts[1].length >= 1 && parts[1].length <= 2;
      s = isDecimal ? `${parts[0]}.${parts[1]}` : parts.join("");
    }
  }
  const n = Number(s);
  return Number.isFinite(n) && n > 0 ? n : NaN;
}

export function formatAmount(n: number | undefined): string {
  if (n === undefined || !Number.isFinite(n)) return "";
  const [int, frac] = n.toFixed(2).split(".");
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  return frac === "00" ? grouped : `${grouped},${frac}`;
}

function minutesBetween(a: string, b: string): number | null {
  if (!a || !b) return null;
  const ta = Date.parse(a);
  const tb = Date.parse(b);
  if (Number.isNaN(ta) || Number.isNaN(tb)) return null;
  return Math.abs(ta - tb) / 60000;
}

/**
 * Chekdagi va foydalanuvchi bank ilovasida O'ZI ko'rgan ma'lumotlarni solishtiradi.
 * Bu funksiya bank bilan bog'lanmaydi va to'lovni tasdiqlamaydi.
 */
export function compareReceipt(receipt: ReceiptFields, bank: BankFields): AnalysisResult {
  const findings: Finding[] = [];
  const details: { label: string; value: string }[] = [];
  const checked: string[] = [];
  const limitations = [LIMITATION_BANK, "Rasm ko‘rinishidan chekning haqiqiyligi aniqlanmaydi."];
  const rAmount = parseAmount(receipt.amount);
  const advice = "Mahsulotni topshirmang. Avval bankning rasmiy ilovasida kirim borligini o‘zingiz tekshiring.";

  if (Number.isFinite(rAmount)) details.push({ label: "Chekdagi summa", value: `${formatAmount(rAmount)} UZS` });
  if (receipt.dateTime) details.push({ label: "Chekdagi vaqt", value: receipt.dateTime.replace("T", " ") });
  if (receipt.txId) details.push({ label: "Chekdagi tranzaksiya ID", value: receipt.txId });

  let outcome: CompareOutcome;
  if (!Number.isFinite(rAmount)) {
    outcome = "UNKNOWN";
    limitations.unshift("Chekdagi summa kiritilmagan yoki noto‘g‘ri. Solishtirish uchun summa kerak.");
  } else if (bank.seen === "no") {
    outcome = "MISMATCH";
    details.push({ label: "Bank ilovasida kirim", value: "Ko‘rilmagan (foydalanuvchi aytgan)" });
    findings.push({
      ruleId: "receipt-no-credit",
      title: "Bank ilovasida kirim ko‘rilmagan",
      severity: "high",
      reason: "Siz bank ilovangizda bu to‘lovni ko‘rmaganingizni bildirdingiz. Chek rasmi pul tushganini isbotlamaydi.",
      advice,
    });
  } else if (bank.seen === "unchecked") {
    outcome = "UNKNOWN";
    details.push({ label: "Bank ilovasida kirim", value: "Tekshirilmagan" });
    limitations.unshift("Bank kirimi tekshirilmagan. Chekning o‘zi yetarli dalil emas.");
  } else {
    const bAmount = parseAmount(bank.amount);
    details.push({ label: "Bank ilovasida kirim", value: "Ko‘rilgan (foydalanuvchi aytgan)" });
    if (!Number.isFinite(bAmount)) {
      outcome = "UNKNOWN";
      limitations.unshift("Bank ilovasida ko‘rgan summangiz kiritilmagan. Solishtirish uchun ma’lumot yetarli emas.");
    } else {
      details.push({ label: "Bank ilovasidagi summa", value: `${formatAmount(bAmount)} UZS` });
      checked.push("Summa");
      if (Math.abs(bAmount - rAmount) >= 0.01) {
        findings.push({
          ruleId: "receipt-amount",
          title: "Summalar mos emas",
          severity: "high",
          reason: `Chekda ${formatAmount(rAmount)} UZS, bank ilovasida esa ${formatAmount(bAmount)} UZS. Farq: ${formatAmount(Math.abs(rAmount - bAmount))} UZS.`,
          advice,
        });
      }
      if (receipt.dateTime && bank.dateTime) {
        checked.push("Sana va vaqt");
        const diff = minutesBetween(receipt.dateTime, bank.dateTime);
        if (diff !== null && diff > 24 * 60) {
          findings.push({
            ruleId: "receipt-time",
            title: "Vaqt farqi bir kundan ko‘p",
            severity: "high",
            reason: "Chekdagi va bank ilovasidagi vaqt orasida 24 soatdan ko‘p farq bor. Bu boshqa to‘lov bo‘lishi mumkin.",
            advice,
          });
        } else if (diff !== null && diff > 30) {
          findings.push({
            ruleId: "receipt-time-minor",
            title: "Vaqt farqi 30 daqiqadan ko‘p",
            severity: "caution",
            reason: `Vaqtlar orasida taxminan ${Math.round(diff)} daqiqa farq bor. To‘lovlar ba’zan kechikib tushadi, lekin aynan shu to‘lov ekanini tekshiring.`,
            advice: "Bank ilovasida tranzaksiya tafsilotlarini oching va summa hamda jo‘natuvchini solishtiring.",
          });
        }
      } else {
        limitations.push("Vaqt solishtirilmadi: ikkala vaqt ham kiritilmagan.");
      }
      if (receipt.txId && bank.orderId) {
        checked.push("Tranzaksiya ID");
        if (receipt.txId.trim().toLowerCase() !== bank.orderId.trim().toLowerCase()) {
          findings.push({
            ruleId: "receipt-txid",
            title: "Tranzaksiya raqamlari mos emas",
            severity: "high",
            reason: "Chekdagi ID bank ilovasida ko‘rgan ID bilan bir xil emas.",
            advice,
          });
        }
      } else {
        limitations.push("Tranzaksiya ID solishtirilmadi: ikkala ID ham kiritilmagan.");
      }
      outcome = findings.some((x) => x.severity === "high") ? "MISMATCH" : "MATCH";
    }
  }

  const state = outcome === "UNKNOWN" ? "insufficient" : findings.length > 0 ? "findings" : "no-findings";
  const level = findings.some((x) => x.severity === "high") ? "high" : findings.length > 0 ? "caution" : undefined;
  return {
    kind: "receipt",
    state,
    level,
    compare: outcome,
    findings,
    details,
    inputsChecked: checked,
    limitations,
    generatedAt: new Date().toISOString(),
    engineVersion: ENGINE_VERSION,
  };
}

export function compareLabel(outcome: CompareOutcome | undefined): string {
  if (outcome === "MATCH") return "Qo‘lda kiritilgan ma’lumotlar mos";
  if (outcome === "MISMATCH") return "Farq aniqlandi";
  return "Tekshirish uchun ma’lumot yetmaydi";
}

export interface CompareRow {
  label: string;
  receipt: string;
  bank: string;
  status: "ok" | "diff" | "none";
  note?: string;
}

/** Natija jadvali uchun: har bir maydon chekda, bank ilovasida (foydalanuvchi aytgan) va holati. */
export function compareRows(receipt: ReceiptFields, bank: BankFields): CompareRow[] {
  const r = parseAmount(receipt.amount);
  const b = parseAmount(bank.amount);
  const seen = bank.seen === "yes";
  const fmt = (n: number) => (Number.isFinite(n) ? `${formatAmount(n)} UZS` : "—");
  const amountDiff = seen && Number.isFinite(r) && Number.isFinite(b) && Math.abs(r - b) >= 0.01;
  const timeDiff = minutesBetween(receipt.dateTime, bank.dateTime);
  return [
    {
      label: "Summa",
      receipt: fmt(r),
      bank: bank.seen === "no" ? "kirim yo‘q" : seen ? fmt(b) : "tekshirilmagan",
      status: bank.seen === "no" ? "diff" : !Number.isFinite(r) || !seen || !Number.isFinite(b) ? "none" : amountDiff ? "diff" : "ok",
      note: amountDiff ? `Farq: ${formatAmount(Math.abs(r - b))} UZS` : undefined,
    },
    {
      label: "Sana va vaqt",
      receipt: receipt.dateTime ? receipt.dateTime.replace("T", " ") : "—",
      bank: seen && bank.dateTime ? bank.dateTime.replace("T", " ") : "—",
      status: !seen || timeDiff === null ? "none" : timeDiff > 24 * 60 ? "diff" : "ok",
      note: seen && timeDiff !== null && timeDiff > 30 ? `Farq: ~${Math.round(timeDiff)} daqiqa` : undefined,
    },
    {
      label: "Tranzaksiya ID",
      receipt: receipt.txId || "—",
      bank: seen && bank.orderId ? bank.orderId : "—",
      status: !seen || !receipt.txId || !bank.orderId ? "none" : receipt.txId.trim().toLowerCase() === bank.orderId.trim().toLowerCase() ? "ok" : "diff",
    },
  ];
}
