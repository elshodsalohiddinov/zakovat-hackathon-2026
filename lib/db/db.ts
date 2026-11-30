import Dexie, { type EntityTable } from "dexie";
import type {
  Attachment,
  AuditEntry,
  CaseRecord,
  ComplaintDraft,
  ComplaintTemplate,
  Faq,
  Feedback,
  Guide,
  LabTest,
  RiskRule,
  Scenario,
  Setting,
  Source,
} from "@/types/domain";
import { DEFAULT_SCENARIOS } from "@/data/default-scenarios";
import { DEFAULT_RULES } from "@/data/default-rules";
import { DEFAULT_FAQS, DEFAULT_GUIDES, DEFAULT_LAB_TESTS, DEFAULT_SOURCES, DEFAULT_TEMPLATES } from "@/data/default-content";

export const DB_NAME = "dalilbox";
export const SCHEMA_VERSION = 1;

/** Barcha ma'lumotlar faqat shu brauzerning IndexedDB xotirasida saqlanadi. Serverga hech narsa yuborilmaydi. */
export class DalilDB extends Dexie {
  scenarios!: EntityTable<Scenario, "id">;
  rules!: EntityTable<RiskRule, "id">;
  cases!: EntityTable<CaseRecord, "id">;
  attachments!: EntityTable<Attachment, "id">;
  drafts!: EntityTable<ComplaintDraft, "id">;
  templates!: EntityTable<ComplaintTemplate, "id">;
  guides!: EntityTable<Guide, "id">;
  faqs!: EntityTable<Faq, "id">;
  sources!: EntityTable<Source, "id">;
  feedback!: EntityTable<Feedback, "id">;
  audit!: EntityTable<AuditEntry, "id">;
  settings!: EntityTable<Setting, "key">;
  labTests!: EntityTable<LabTest, "id">;

  constructor() {
    super(DB_NAME);
    this.version(SCHEMA_VERSION).stores({
      scenarios: "id, slug, status, sortOrder",
      rules: "id, enabled, priority",
      cases: "id, status, scenarioId, updatedAt, createdAt",
      attachments: "id, caseId",
      drafts: "id, caseId",
      templates: "id, status",
      guides: "id, slug, order",
      faqs: "id, order",
      sources: "id",
      feedback: "id, status, createdAt",
      audit: "id, timestamp, category",
      settings: "key",
      labTests: "id",
    });
    this.on("populate", (tx) => {
      tx.table("scenarios").bulkAdd(DEFAULT_SCENARIOS);
      tx.table("rules").bulkAdd(DEFAULT_RULES);
      tx.table("templates").bulkAdd(DEFAULT_TEMPLATES);
      tx.table("guides").bulkAdd(DEFAULT_GUIDES);
      tx.table("faqs").bulkAdd(DEFAULT_FAQS);
      tx.table("sources").bulkAdd(DEFAULT_SOURCES);
      tx.table("labTests").bulkAdd(DEFAULT_LAB_TESTS);
    });
  }
}

export const db = new DalilDB();

export const STORAGE_ERROR = "Brauzeringiz ma’lumotni saqlay olmayapti. Eksport qilish imkoniyatini tekshiring yoki boshqa brauzerdan foydalaning.";

/** IndexedDB haqiqatan ishlayotganini tekshiradi. */
export async function checkStorage(): Promise<boolean> {
  try {
    if (typeof indexedDB === "undefined") return false;
    await db.open();
    await db.settings.count();
    return true;
  } catch {
    return false;
  }
}

export function storageMessage(err: unknown): string {
  const name = err instanceof Error ? err.name : "";
  if (name === "QuotaExceededError" || (err instanceof Dexie.DexieError && err.inner?.name === "QuotaExceededError")) {
    return "Brauzer xotirasi to‘ldi. Keraksiz ishlarni yoki fayllarni o‘chirib, qayta urinib ko‘ring.";
  }
  return STORAGE_ERROR;
}

/**
 * Brauzerdan «doimiy saqlash»ni so'raydi: aks holda joy tanqis bo'lganda yoki (Safari) uzoq foydalanilmaganda
 * IndexedDB avtomatik tozalanishi mumkin. Faqat foydalanuvchi saqlash tugmasini bosganda chaqiriladi.
 */
export async function requestPersistence(): Promise<boolean | null> {
  try {
    if (typeof navigator === "undefined" || !navigator.storage?.persist) return null;
    if (await navigator.storage.persisted()) return true;
    return await navigator.storage.persist();
  } catch {
    return null;
  }
}

/** Telegram, Instagram, Facebook, TikTok kabi ilovalar ichidagi brauzer: yopilganda ma'lumot o'chishi mumkin. */
export function isInAppBrowser(ua: string): boolean {
  return /Instagram|FBAN|FBAV|FB_IAB|Telegram|Line\/|MicroMessenger|TikTok|musical_ly|Snapchat|; wv\)/i.test(ua);
}

export interface StorageHealth {
  indexedDb: boolean;
  persisted: boolean | null;
  usageMb: number | null;
  quotaMb: number | null;
  inApp: boolean;
  origin: string;
}

export async function storageHealth(): Promise<StorageHealth> {
  const indexedDb = await checkStorage();
  let persisted: boolean | null = null;
  let usageMb: number | null = null;
  let quotaMb: number | null = null;
  try {
    if (navigator.storage?.persisted) persisted = await navigator.storage.persisted();
    if (navigator.storage?.estimate) {
      const e = await navigator.storage.estimate();
      usageMb = e.usage != null ? Math.round(e.usage / 1024 / 102.4) / 10 : null;
      quotaMb = e.quota != null ? Math.round(e.quota / 1024 / 1024) : null;
    }
  } catch {
    // ixtiyoriy ma'lumot
  }
  return { indexedDb, persisted, usageMb, quotaMb, inApp: isInAppBrowser(navigator.userAgent), origin: location.host };
}
