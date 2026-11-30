import { z } from "zod";

// Zaxira nusxa (backup) formati va tekshiruvi. Noto'g'ri fayl tushunarli sabab bilan rad etiladi.

export const BACKUP_APP = "dalilbox";
export const BACKUP_VERSION = 1;

const str = (max: number) => z.string().max(max);
const severity = z.enum(["info", "caution", "high"]);
const state = z.enum(["findings", "no-findings", "insufficient"]);

const finding = z.object({
  ruleId: str(120),
  title: str(300),
  severity,
  snippet: str(600).optional(),
  reason: str(1200),
  advice: str(1200),
  sourceId: str(120).optional(),
});

const analysisResult = z.object({
  kind: z.enum(["message", "url", "qr", "receipt", "scenario"]),
  state,
  level: severity.optional(),
  compare: z.enum(["MATCH", "MISMATCH", "UNKNOWN"]).optional(),
  findings: z.array(finding).max(100),
  details: z.array(z.object({ label: str(200), value: str(2500) })).max(50),
  inputsChecked: z.array(str(300)).max(30),
  limitations: z.array(str(600)).max(30),
  generatedAt: str(40),
  engineVersion: str(20),
  scan: z
    .object({
      inputType: z.enum(["url", "qr-url", "qr-text", "qr-wifi", "qr-other"]),
      safeDisplay: str(2500),
      host: str(300).optional(),
      hostUnicode: str(300).optional(),
      sensitive: z.boolean(),
      sensitiveKeys: z.array(str(60)).max(30),
      overall: z.enum(["known_malicious", "suspicious", "no_known_signals", "unknown", "invalid"]),
      external: z.object({
        status: z.enum(["not_requested", "blocked_sensitive", "blocked_private", "unconfigured", "checked", "failed", "rate_limited"]),
        provider: str(60).optional(),
        scope: z.enum(["full", "host"]).optional(),
        checkedAt: str(40).optional(),
        threats: z.array(str(60)).max(10).optional(),
        message: str(300).optional(),
      }),
      extractedUrls: z.array(str(700)).max(10).optional(),
      rulesVersion: str(20),
    })
    .optional(),
});

const caseStatus = z.enum(["draft", "collecting", "ready", "closed"]);

export const caseSchema = z.object({
  id: str(80).min(1),
  ownerRole: z.enum(["buyer", "seller", "other"]),
  scenarioId: str(80),
  title: str(200).min(1),
  status: caseStatus,
  description: str(6000),
  amount: z.number().finite().nonnegative().optional(),
  currency: z.literal("UZS"),
  purchaseDate: str(40).optional(),
  sellerName: str(200).optional(),
  sellerContact: str(200).optional(),
  facts: z.array(z.object({ key: str(80), label: str(300), value: str(6000) })).max(60),
  events: z
    .array(z.object({ id: str(80), date: str(40), title: str(300), description: str(3000), attachmentIds: z.array(str(80)).max(50), sourceType: z.enum(["user", "system"]) }))
    .max(300),
  checklist: z.array(z.object({ id: str(80), label: str(400), done: z.boolean() })).max(100),
  observations: z.array(z.object({ id: str(80), createdAt: str(40), inputSummary: str(800), result: analysisResult })).max(200),
  statusLog: z.array(z.object({ from: caseStatus.nullable(), to: caseStatus, at: str(40) })).max(300),
  consent: z.boolean(),
  isDemo: z.boolean().optional(),
  createdAt: str(40),
  updatedAt: str(40),
});

export const attachmentBackupSchema = z.object({
  id: str(80).min(1),
  caseId: str(80).min(1),
  fileName: str(200),
  displaySafeName: str(200),
  mimeType: z.enum(["image/png", "image/jpeg", "image/webp", "application/pdf"]),
  bytes: z.number().int().nonnegative(),
  createdAt: str(40),
  fileDate: str(40).optional(),
  sourceDescription: str(300).optional(),
  note: str(600).optional(),
  dataBase64: z.string().regex(/^[A-Za-z0-9+/=]*$/, "Fayl ma’lumoti base64 emas"),
});

export const draftSchema = z.object({
  id: str(80).min(1),
  caseId: str(80).min(1),
  templateId: str(80),
  type: z.enum(["shikoyat", "refund", "umumiy"]),
  recipient: str(400),
  senderName: str(300),
  senderContact: str(300),
  senderRegion: str(300),
  requestText: str(4000),
  content: str(30000),
  status: z.enum(["draft", "approved"]),
  lastEditedAt: str(40),
  userApprovedAt: str(40).optional(),
});

export const ruleSchema = z.object({
  id: str(80).min(1),
  title: str(200).min(1),
  scenarioIds: z.array(str(80)).max(60),
  appliesTo: z.enum(["text", "url", "both"]),
  matcherType: z.enum(["keyword", "contains", "regex"]),
  patterns: z.array(str(200).min(1)).min(1).max(60),
  severity,
  reason: str(1200),
  advice: str(1200),
  sourceId: str(80).optional(),
  enabled: z.boolean(),
  priority: z.number().int().min(0).max(1000),
  isDefault: z.boolean(),
  updatedAt: str(40),
});

export const scenarioSchema = z.object({
  id: str(80).min(1),
  slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(60),
  titleUz: str(120).min(1),
  descriptionUz: str(180),
  fullDescUz: str(1500),
  knownUz: z.array(str(400)).max(20),
  unknownUz: z.array(str(400)).max(20),
  icon: str(40),
  actor: z.enum(["buyer", "seller", "all"]),
  category: z.enum(["chek", "savdo", "xabar", "qr", "kuryer", "qaytarish", "taklif"]),
  checkKind: z.enum(["receipt", "url", "message", "qr", "form"]),
  questions: z.array(str(400)).max(20),
  evidenceChecklist: z.array(str(400)).max(30),
  nextSteps: z.array(str(400)).max(20),
  status: z.enum(["active", "archived"]),
  sortOrder: z.number().finite(),
  version: z.number().int(),
  isDefault: z.boolean(),
  updatedAt: str(40),
});

const loose = z.looseObject({ id: str(80).min(1) });

export const backupSchema = z.object({
  app: z.literal(BACKUP_APP),
  schemaVersion: z.number().int(),
  exportedAt: str(40),
  scope: z.enum(["cases", "full"]),
  cases: z.array(caseSchema).max(2000),
  attachments: z.array(attachmentBackupSchema).max(5000),
  drafts: z.array(draftSchema).max(5000),
  catalog: z
    .object({
      scenarios: z.array(scenarioSchema).max(200),
      rules: z.array(ruleSchema).max(500),
      templates: z.array(loose).max(200),
      guides: z.array(loose).max(500),
      faqs: z.array(loose).max(500),
      sources: z.array(loose).max(500),
    })
    .optional(),
});

export type BackupFile = z.infer<typeof backupSchema>;

export type ParseBackupResult = { ok: true; data: BackupFile } | { ok: false; error: string };

/** JSON matnini tekshiradi. Xato bo'lsa odam tushunadigan sabab qaytaradi. */
export function parseBackup(text: string): ParseBackupResult {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, error: "Fayl JSON formatida emas yoki buzilgan." };
  }
  if (!raw || typeof raw !== "object" || (raw as { app?: unknown }).app !== BACKUP_APP) {
    return { ok: false, error: "Bu DalilBox zaxira fayli emas." };
  }
  const version = (raw as { schemaVersion?: unknown }).schemaVersion;
  if (typeof version !== "number") return { ok: false, error: "Zaxira faylida versiya ko‘rsatilmagan." };
  if (version > BACKUP_VERSION) return { ok: false, error: `Bu fayl yangiroq versiyada (${version}) yaratilgan. Hozirgi ilova faqat ${BACKUP_VERSION}-versiyani o‘qiydi.` };
  const parsed = backupSchema.safeParse(raw);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return { ok: false, error: `Zaxira fayli tuzilishi noto‘g‘ri: ${issue.path.join(".") || "ildiz"} — ${issue.message}` };
  }
  const caseIds = new Set(parsed.data.cases.map((c) => c.id));
  if (parsed.data.attachments.some((a) => !caseIds.has(a.caseId))) {
    return { ok: false, error: "Zaxira faylida ishga bog‘lanmagan dalil fayli bor." };
  }
  return { ok: true, data: parsed.data };
}
