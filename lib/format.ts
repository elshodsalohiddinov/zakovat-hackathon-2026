import type { Actor, CaseStatus, OwnerRole, ScenarioCategory, Severity } from "@/types/domain";

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

/** "2026-11-28" yoki ISO satrni "28.11.2026" ko'rinishiga keltiradi (lokalga bog'liq emas). */
export function fmtDate(value: string | undefined): string {
  if (!value) return "—";
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  if (m && value.length <= 10) return `${m[3]}.${m[2]}.${m[1]}`;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}`;
}

export function fmtDateTime(value: string | undefined): string {
  if (!value) return "—";
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return fmtDate(value);
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function todayIsoDate(): string {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function fmtBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}

export const STATUS_LABEL: Record<CaseStatus, string> = {
  draft: "Qoralama",
  collecting: "Dalil yig‘ilmoqda",
  ready: "Murojaatga tayyor",
  closed: "Yopilgan",
};
export const STATUS_ORDER: CaseStatus[] = ["draft", "collecting", "ready", "closed"];

export const ROLE_LABEL: Record<OwnerRole, string> = { buyer: "Xaridor", seller: "Sotuvchi", other: "Boshqa" };
export const ACTOR_LABEL: Record<Actor, string> = { buyer: "Xaridor", seller: "Sotuvchi", all: "Hamma" };
export const CATEGORY_LABEL: Record<ScenarioCategory, string> = {
  chek: "Chek",
  savdo: "Savdo",
  xabar: "Xabar",
  qr: "QR",
  kuryer: "Kuryer",
  qaytarish: "Qaytarish",
  taklif: "Ish / investitsiya",
};
export const SEVERITY_LABEL: Record<Severity, string> = { info: "Ma’lumot", caution: "Ehtiyot bo‘ling", high: "Yuqori xavf belgisi" };
export const LEVEL_LABEL: Record<Severity, string> = { info: "past", caution: "o‘rtacha", high: "yuqori" };

export function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
