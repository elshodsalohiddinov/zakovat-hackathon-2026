import { db, requestPersistence } from "@/lib/db/db";
import type { Attachment, AuditEntry, CaseEvent, CaseRecord, CaseStatus, Observation, Scenario } from "@/types/domain";
import { newId, nowIso, safeFileName, sanitizeText } from "@/lib/security/sanitize";
import { DEFAULT_SCENARIOS } from "@/data/default-scenarios";
import { DEFAULT_RULES } from "@/data/default-rules";
import { makeThumbnail } from "@/lib/image/thumb";
import { DEFAULT_FAQS, DEFAULT_GUIDES, DEFAULT_LAB_TESTS, DEFAULT_SOURCES, DEFAULT_TEMPLATES, DEMO_FEEDBACK } from "@/data/default-content";

/** Lokal audit: faqat texnik xulosa yoziladi. Ish matni, fayl mazmuni va shaxsiy ma'lumot YOZILMAYDI. */
export async function logAudit(category: string, action: AuditEntry["action"], entityId: string, summary: string): Promise<void> {
  try {
    await db.audit.add({ id: newId("au"), category, action, entityId, summary: sanitizeText(summary, 200), timestamp: nowIso() });
  } catch {
    // Audit yozilmasa ham asosiy amal to'xtamasligi kerak.
  }
}

export interface NewCaseInput {
  ownerRole: CaseRecord["ownerRole"];
  scenario: Scenario | undefined;
  title: string;
  status?: CaseStatus;
  description?: string;
  amount?: number;
  purchaseDate?: string;
  sellerName?: string;
  sellerContact?: string;
  facts?: CaseRecord["facts"];
  events?: CaseEvent[];
  observations?: Observation[];
  consent?: boolean;
  isDemo?: boolean;
}

export async function createCase(input: NewCaseInput): Promise<CaseRecord> {
  const now = nowIso();
  const status = input.status ?? "collecting";
  const record: CaseRecord = {
    id: newId("case"),
    ownerRole: input.ownerRole,
    scenarioId: input.scenario?.id ?? "",
    title: sanitizeText(input.title, 160).trim() || "Nomsiz ish",
    status,
    description: sanitizeText(input.description ?? "", 5000),
    amount: input.amount,
    currency: "UZS",
    purchaseDate: input.purchaseDate || undefined,
    sellerName: input.sellerName ? sanitizeText(input.sellerName, 160) : undefined,
    sellerContact: input.sellerContact ? sanitizeText(input.sellerContact, 160) : undefined,
    facts: input.facts ?? [],
    events: input.events ?? [],
    checklist: (input.scenario?.evidenceChecklist ?? []).map((label) => ({ id: newId("chk"), label, done: false })),
    observations: input.observations ?? [],
    statusLog: [{ from: null, to: status, at: now }],
    consent: input.consent ?? false,
    isDemo: input.isDemo,
    createdAt: now,
    updatedAt: now,
  };
  await db.cases.add(record);
  // Birinchi ish saqlanganda brauzerdan doimiy saqlash so'raladi (avtomatik tozalanishdan himoya).
  if (!input.isDemo) void requestPersistence();
  await logAudit("case", "create", record.id, `Ish yaratildi (holat: ${input.scenario?.slug ?? "tanlanmagan"})`);
  return record;
}

export async function updateCase(id: string, patch: Partial<CaseRecord>, auditSummary?: string): Promise<void> {
  const updated = await db.cases.update(id, { ...patch, updatedAt: nowIso() });
  if (!updated) throw new Error("Ish topilmadi");
  if (auditSummary) await logAudit("case", "update", id, auditSummary);
}

export async function setCaseStatus(record: CaseRecord, to: CaseStatus): Promise<void> {
  if (record.status === to) return;
  await updateCase(record.id, { status: to, statusLog: [...record.statusLog, { from: record.status, to, at: nowIso() }] }, `Status: ${record.status} → ${to}`);
}

export async function deleteCase(id: string): Promise<void> {
  await db.transaction("rw", db.cases, db.attachments, db.drafts, async () => {
    await db.attachments.where("caseId").equals(id).delete();
    await db.drafts.where("caseId").equals(id).delete();
    await db.cases.delete(id);
  });
  await logAudit("case", "delete", id, "Ish va unga tegishli fayllar o‘chirildi");
}

export async function addObservation(caseId: string, observation: Omit<Observation, "id" | "createdAt">): Promise<void> {
  const record = await db.cases.get(caseId);
  if (!record) throw new Error("Ish topilmadi");
  const obs: Observation = { ...observation, inputSummary: sanitizeText(observation.inputSummary, 600), id: newId("obs"), createdAt: nowIso() };
  await updateCase(caseId, { observations: [...record.observations, obs] }, `Tekshiruv qaydi qo‘shildi (${observation.result.kind})`);
}

export interface AttachmentMeta {
  sourceDescription?: string;
  note?: string;
  fileDate?: string;
}

export async function addAttachment(caseId: string, file: File, meta: AttachmentMeta = {}): Promise<Attachment> {
  // Thumbnail saqlashdan OLDIN, tranzaksiyadan tashqarida yaratiladi (IndexedDB tranzaksiyasi kutishga chidamaydi).
  const t = typeof document !== "undefined" ? await makeThumbnail(file) : null;
  const att: Attachment = {
    id: newId("att"),
    caseId,
    fileName: safeFileName(file.name),
    displaySafeName: safeFileName(file.name),
    mimeType: file.type,
    bytes: file.size,
    blob: file.slice(0, file.size, file.type),
    thumb: t?.thumb,
    width: t?.width,
    height: t?.height,
    createdAt: nowIso(),
    fileDate: meta.fileDate || undefined,
    sourceDescription: meta.sourceDescription ? sanitizeText(meta.sourceDescription, 200) : undefined,
    note: meta.note ? sanitizeText(meta.note, 500) : undefined,
  };
  await db.transaction("rw", db.cases, db.attachments, async () => {
    await db.attachments.add(att);
    await db.cases.update(caseId, { updatedAt: nowIso() });
  });
  await logAudit("attachment", "create", att.id, `Dalil fayli qo‘shildi (${att.mimeType}, ${att.bytes} bayt)`);
  return att;
}

export async function removeAttachment(att: Attachment): Promise<void> {
  await db.transaction("rw", db.cases, db.attachments, async () => {
    await db.attachments.delete(att.id);
    const record = await db.cases.get(att.caseId);
    if (record) {
      await db.cases.update(att.caseId, {
        events: record.events.map((e) => ({ ...e, attachmentIds: e.attachmentIds.filter((x) => x !== att.id) })),
        updatedAt: nowIso(),
      });
    }
  });
  await logAudit("attachment", "delete", att.id, "Dalil fayli o‘chirildi");
}

/** Import qilingan yoki eski yozuvlar uchun keyinroq yaratilgan thumbnail'ni saqlaydi. */
export async function saveThumb(id: string, thumb: Blob): Promise<void> {
  try {
    await db.attachments.update(id, { thumb });
  } catch {
    // saqlanmasa ham ko'rinish ishlayveradi
  }
}

/** Foydalanuvchining barcha ishlari, fayllari va qoralamalarini o'chiradi. Katalogga tegmaydi. */
export async function wipeUserData(): Promise<void> {
  await db.transaction("rw", db.cases, db.attachments, db.drafts, async () => {
    await db.cases.clear();
    await db.attachments.clear();
    await db.drafts.clear();
  });
  await logAudit("case", "reset", "all", "Barcha ishlar va dalil fayllari o‘chirildi");
}

export type CatalogPart = "scenarios" | "rules" | "templates" | "guides" | "sources" | "labTests";

export async function resetCatalog(part: CatalogPart): Promise<void> {
  if (part === "scenarios") {
    await db.transaction("rw", db.scenarios, async () => {
      await db.scenarios.clear();
      await db.scenarios.bulkAdd(DEFAULT_SCENARIOS);
    });
  } else if (part === "rules") {
    await db.transaction("rw", db.rules, async () => {
      await db.rules.clear();
      await db.rules.bulkAdd(DEFAULT_RULES);
    });
  } else if (part === "templates") {
    await db.transaction("rw", db.templates, async () => {
      await db.templates.clear();
      await db.templates.bulkAdd(DEFAULT_TEMPLATES);
    });
  } else if (part === "guides") {
    await db.transaction("rw", db.guides, db.faqs, async () => {
      await db.guides.clear();
      await db.faqs.clear();
      await db.guides.bulkAdd(DEFAULT_GUIDES);
      await db.faqs.bulkAdd(DEFAULT_FAQS);
    });
  } else if (part === "sources") {
    await db.transaction("rw", db.sources, async () => {
      await db.sources.clear();
      await db.sources.bulkAdd(DEFAULT_SOURCES);
    });
  } else {
    await db.transaction("rw", db.labTests, async () => {
      await db.labTests.clear();
      await db.labTests.bulkAdd(DEFAULT_LAB_TESTS);
    });
  }
  await logAudit(part, "reset", "all", "Boshlang‘ich holatga qaytarildi");
}

export async function resetEverything(): Promise<void> {
  await wipeUserData();
  for (const part of ["scenarios", "rules", "templates", "guides", "sources", "labTests"] as CatalogPart[]) await resetCatalog(part);
  await db.feedback.clear();
  await db.settings.clear();
  await db.audit.clear();
  await logAudit("settings", "reset", "all", "Hammasi boshlang‘ich holatga qaytarildi");
}

export async function getSetting(key: string): Promise<string | undefined> {
  return (await db.settings.get(key))?.value;
}

export async function setSetting(key: string, value: string): Promise<void> {
  await db.settings.put({ key, value, updatedAt: nowIso() });
}

/** Hakaton namoyishi uchun NAMUNA ma'lumotlar. Har biri isDemo bilan belgilanadi. */
export async function seedDemo(): Promise<void> {
  await removeDemo();
  const scenarios = await db.scenarios.toArray();
  const find = (slug: string) => scenarios.find((s) => s.slug === slug);
  await createCase({
    ownerRole: "buyer",
    scenario: find("mahsulot-kelmadi"),
    title: "Telefon g‘ilofi kelmadi",
    description: "Onlayn do‘kondan g‘ilof buyurtma qilindi, to‘lov qilindi, va’da qilingan muddatda kelmadi.",
    amount: 85000,
    purchaseDate: "2026-11-10",
    sellerName: "Onlayn do‘kon (misol)",
    events: [
      { id: newId("ev"), date: "2026-11-10", title: "Buyurtma berildi va to‘lov qilindi", description: "", attachmentIds: [], sourceType: "user" },
      { id: newId("ev"), date: "2026-11-15", title: "Va’da qilingan yetkazish sanasi", description: "", attachmentIds: [], sourceType: "user" },
    ],
    consent: true,
    isDemo: true,
  });
  await createCase({
    ownerRole: "seller",
    scenario: find("soxta-chek"),
    title: "Xaridor chek yubordi, kirim ko‘rinmadi",
    description: "Xaridor to‘lov chekini yubordi. Bank ilovasida kirim ko‘rinmadi, mahsulot topshirilmadi.",
    amount: 250000,
    sellerName: "Xaridor (misol)",
    status: "draft",
    consent: true,
    isDemo: true,
  });
  await db.feedback.bulkPut(DEMO_FEEDBACK);
  await logAudit("settings", "create", "demo", "Namuna (DEMO) ma’lumotlar qo‘shildi");
}

export async function removeDemo(): Promise<void> {
  const demoCases = (await db.cases.toArray()).filter((c) => c.isDemo);
  for (const c of demoCases) await deleteCase(c.id);
  const demoFeedback = (await db.feedback.toArray()).filter((f) => f.isDemo);
  await db.feedback.bulkDelete(demoFeedback.map((f) => f.id));
}
