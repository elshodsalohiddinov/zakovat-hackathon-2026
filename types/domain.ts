// DalilBox domen shartnomalari. Barcha modullar shu turlardan foydalanadi.

export type Actor = "buyer" | "seller" | "all";
export type OwnerRole = "buyer" | "seller" | "other";
export type ScenarioCategory = "chek" | "savdo" | "xabar" | "qr" | "kuryer" | "qaytarish" | "taklif";
export type CheckKind = "receipt" | "url" | "message" | "qr" | "form";

export interface Scenario {
  id: string;
  slug: string;
  titleUz: string;
  descriptionUz: string; // qisqa, 180 belgigacha
  fullDescUz: string; // "Qanday xavf?"
  knownUz: string[]; // "Nimani bilamiz?"
  unknownUz: string[]; // "Nimani bilmaymiz?"
  icon: string;
  actor: Actor;
  category: ScenarioCategory;
  checkKind: CheckKind;
  questions: string[]; // "Nimani tekshirasiz?"
  evidenceChecklist: string[];
  nextSteps: string[];
  status: "active" | "archived";
  sortOrder: number;
  version: number;
  isDefault: boolean;
  updatedAt: string;
}

export type Severity = "info" | "caution" | "high";
export type MatcherType = "keyword" | "contains" | "regex";

export interface RiskRule {
  id: string;
  title: string;
  scenarioIds: string[]; // bo'sh = barcha holatlar
  appliesTo: "text" | "url" | "both";
  matcherType: MatcherType;
  patterns: string[];
  severity: Severity;
  reason: string;
  advice: string;
  sourceId?: string;
  enabled: boolean;
  priority: number;
  isDefault: boolean;
  updatedAt: string;
}

export interface Finding {
  ruleId: string;
  title: string;
  severity: Severity;
  snippet?: string;
  reason: string;
  advice: string;
  sourceId?: string;
}

export type ResultState = "findings" | "no-findings" | "insufficient";
export type CompareOutcome = "MATCH" | "MISMATCH" | "UNKNOWN";

export interface AnalysisResult {
  kind: "message" | "url" | "qr" | "receipt" | "scenario";
  state: ResultState;
  level?: Severity;
  compare?: CompareOutcome;
  findings: Finding[];
  details: { label: string; value: string }[];
  inputsChecked: string[];
  limitations: string[];
  generatedAt: string;
  engineVersion: string;
  /** Faqat havola/QR tekshiruvida: manba, umumiy holat va tashqi baza natijasi. Eski yozuvlarda bo'lmasligi mumkin. */
  scan?: ScanMeta;
}

/** no_known_signals ≠ xavfsiz; unknown ≠ xavfsiz; tashqi bazada topilmagani ≠ xavf yo'q. */
export type ScanOverall = "known_malicious" | "suspicious" | "no_known_signals" | "unknown" | "invalid";
export type ScanInputType = "url" | "qr-url" | "qr-text" | "qr-wifi" | "qr-other";
export type ExternalStatus = "not_requested" | "blocked_sensitive" | "blocked_private" | "unconfigured" | "checked" | "failed" | "rate_limited";

export interface ExternalCheck {
  status: ExternalStatus;
  provider?: string;
  /** full = to'liq havola; host = faqat https://domen/ sahifasi (to'liq havola obro'si EMAS). */
  scope?: "full" | "host";
  checkedAt?: string;
  threats?: string[];
  message?: string;
}

export interface ScanMeta {
  inputType: ScanInputType;
  /** Maxfiy qiymatlari yashirilgan ko'rinish (ekran, saqlash, PDF uchun). */
  safeDisplay: string;
  host?: string;
  hostUnicode?: string;
  sensitive: boolean;
  /** Faqat parametr nomlari, qiymatlar emas. */
  sensitiveKeys: string[];
  overall: ScanOverall;
  external: ExternalCheck;
  /** QR matni ichidagi havolalar (maskalangan). */
  extractedUrls?: string[];
  rulesVersion: string;
}

export type CaseStatus = "draft" | "collecting" | "ready" | "closed";

export interface CaseFact {
  key: string;
  label: string;
  value: string;
}

export interface CaseEvent {
  id: string;
  date: string;
  title: string;
  description: string;
  attachmentIds: string[];
  sourceType: "user" | "system";
}

export interface ChecklistItem {
  id: string;
  label: string;
  done: boolean;
}

export interface Observation {
  id: string;
  createdAt: string;
  inputSummary: string;
  result: AnalysisResult;
}

export interface StatusChange {
  from: CaseStatus | null;
  to: CaseStatus;
  at: string;
}

export interface CaseRecord {
  id: string;
  ownerRole: OwnerRole;
  scenarioId: string;
  title: string;
  status: CaseStatus;
  description: string;
  amount?: number;
  currency: "UZS";
  purchaseDate?: string;
  sellerName?: string;
  sellerContact?: string;
  facts: CaseFact[];
  events: CaseEvent[];
  checklist: ChecklistItem[];
  observations: Observation[];
  statusLog: StatusChange[];
  consent: boolean;
  isDemo?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Attachment {
  id: string;
  caseId: string;
  fileName: string;
  displaySafeName: string;
  mimeType: string;
  bytes: number;
  blob: Blob;
  /** Faqat ekran uchun kichik nusxa (asl fayl o'zgarmaydi). Zaxira faylga kirmaydi. */
  thumb?: Blob;
  width?: number;
  height?: number;
  createdAt: string;
  fileDate?: string;
  sourceDescription?: string;
  note?: string;
}

export type ComplaintType = "shikoyat" | "refund" | "umumiy";

export interface ComplaintDraft {
  id: string;
  caseId: string;
  templateId: string;
  type: ComplaintType;
  recipient: string;
  senderName: string;
  senderContact: string;
  senderRegion: string;
  requestText: string;
  content: string;
  status: "draft" | "approved";
  lastEditedAt: string;
  userApprovedAt?: string;
}

export interface ComplaintTemplate {
  id: string;
  title: string;
  type: ComplaintType;
  version: number;
  body: string;
  requiredFields: string[];
  notes: string;
  status: "active" | "archived";
  isDefault: boolean;
  updatedAt: string;
}

export interface Guide {
  id: string;
  slug: string;
  title: string;
  category: string;
  excerpt: string;
  body: string;
  relatedScenarioSlug?: string;
  sourceIds: string[];
  published: boolean;
  order: number;
  isDefault: boolean;
  updatedAt: string;
}

export interface Faq {
  id: string;
  question: string;
  answer: string;
  order: number;
  published: boolean;
  isDefault: boolean;
  updatedAt: string;
}

export interface Source {
  id: string;
  title: string;
  publisher: string;
  url: string;
  category: string;
  publishedAt?: string;
  checkedAt?: string;
  status: "not-checked" | "reviewed";
  note: string;
  enabled: boolean;
  isDefault: boolean;
  updatedAt: string;
}

export interface Feedback {
  id: string;
  category: "ux" | "bug" | "feature";
  message: string;
  anonymous: boolean;
  status: "open" | "reviewed" | "resolved";
  replyDraft: string;
  isDemo?: boolean;
  createdAt: string;
}

export interface AuditEntry {
  id: string;
  category: string;
  action: "create" | "update" | "archive" | "restore" | "delete" | "reset" | "import" | "export" | "analyze";
  entityId: string;
  summary: string;
  timestamp: string;
}

export interface Setting {
  key: string;
  value: string;
  updatedAt: string;
}

export interface LabTest {
  id: string;
  title: string;
  kind: "message" | "url" | "qrtext" | "receipt";
  scenarioId?: string;
  input: string;
  expectState: ResultState;
  expectRuleIds: string[];
  expectDetail?: string;
  isDefault: boolean;
}
