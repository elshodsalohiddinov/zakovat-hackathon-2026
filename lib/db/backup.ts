import { db } from "@/lib/db/db";
import { logAudit } from "@/lib/db/repo";
import { BACKUP_APP, BACKUP_VERSION, type BackupFile } from "@/lib/db/backup-schema";
import type { Attachment, CaseRecord, ComplaintDraft, ComplaintTemplate, Faq, Guide, RiskRule, Scenario, Source } from "@/types/domain";

const asLoose = <T extends { id: string }>(rows: T[]) => rows as unknown as ({ id: string } & Record<string, unknown>)[];

export async function blobToBase64(blob: Blob): Promise<string> {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binary = "";
  const CHUNK = 0x8000;
  for (let i = 0; i < bytes.length; i += CHUNK) binary += String.fromCharCode(...bytes.subarray(i, i + CHUNK));
  return btoa(binary);
}

export function base64ToBlob(b64: string, mime: string): Blob {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type: mime });
}

/** Ishlar va dalil fayllarini bitta JSON faylga yig'adi. Fayl shaxsiy ma'lumotni o'z ichiga oladi. */
export async function exportBackup(opts: { caseIds?: string[]; scope: "cases" | "full" }): Promise<Blob> {
  const allCases = await db.cases.toArray();
  const cases = opts.caseIds ? allCases.filter((c) => opts.caseIds!.includes(c.id)) : allCases;
  const ids = new Set(cases.map((c) => c.id));
  const attachments = (await db.attachments.toArray()).filter((a) => ids.has(a.caseId));
  const drafts = (await db.drafts.toArray()).filter((d) => ids.has(d.caseId));
  const file: BackupFile = {
    app: BACKUP_APP,
    schemaVersion: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    scope: opts.scope,
    cases,
    attachments: await Promise.all(
      // Thumbnail va o'lchamlar zaxiraga yozilmaydi: import paytida asl fayldan qayta yaratiladi.
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      attachments.map(async ({ blob, thumb: _thumb, width: _w, height: _h, ...meta }) => ({
        ...meta,
        mimeType: meta.mimeType as BackupFile["attachments"][number]["mimeType"],
        dataBase64: await blobToBase64(blob),
      })),
    ),
    drafts,
  };
  if (opts.scope === "full") {
    file.catalog = {
      scenarios: await db.scenarios.toArray(),
      rules: await db.rules.toArray(),
      templates: asLoose(await db.templates.toArray()),
      guides: asLoose(await db.guides.toArray()),
      faqs: asLoose(await db.faqs.toArray()),
      sources: asLoose(await db.sources.toArray()),
    };
  }
  await logAudit("backup", "export", opts.scope, `Zaxira nusxa: ${cases.length} ta ish, ${attachments.length} ta fayl`);
  return new Blob([JSON.stringify(file)], { type: "application/json" });
}

export interface ImportSummary {
  cases: number;
  attachments: number;
  drafts: number;
  skipped: number;
  catalog: boolean;
}

const isStr = (v: unknown): v is string => typeof v === "string";
const okTemplate = (x: Record<string, unknown>) => isStr(x.title) && isStr(x.body) && Array.isArray(x.requiredFields) && isStr(x.status);
const okGuide = (x: Record<string, unknown>) => isStr(x.title) && isStr(x.body) && isStr(x.slug) && Array.isArray(x.sourceIds) && typeof x.order === "number";
const okFaq = (x: Record<string, unknown>) => isStr(x.question) && isStr(x.answer) && typeof x.order === "number";
const okSource = (x: Record<string, unknown>) => isStr(x.title) && isStr(x.url) && /^https:\/\//.test(x.url) && isStr(x.publisher) && isStr(x.status);

/**
 * Tekshirilgan zaxira nusxani bazaga yozadi.
 * policy = "skip": mavjud ID lar o'tkazib yuboriladi; "overwrite": ustidan yoziladi (foydalanuvchi tasdiqlagan bo'lishi shart).
 */
export async function importBackup(data: BackupFile, policy: "skip" | "overwrite", includeCatalog = false): Promise<ImportSummary> {
  const summary: ImportSummary = { cases: 0, attachments: 0, drafts: 0, skipped: 0, catalog: false };
  await db.transaction("rw", db.cases, db.attachments, db.drafts, async () => {
    const existing = new Set((await db.cases.toCollection().primaryKeys()) as string[]);
    const accepted = new Set<string>();
    for (const c of data.cases) {
      if (existing.has(c.id) && policy === "skip") {
        summary.skipped += 1;
        continue;
      }
      if (existing.has(c.id)) {
        await db.attachments.where("caseId").equals(c.id).delete();
        await db.drafts.where("caseId").equals(c.id).delete();
      }
      await db.cases.put(c as CaseRecord);
      accepted.add(c.id);
      summary.cases += 1;
    }
    for (const a of data.attachments) {
      if (!accepted.has(a.caseId)) continue;
      const { dataBase64, ...meta } = a;
      const blob = base64ToBlob(dataBase64, a.mimeType);
      await db.attachments.put({ ...meta, bytes: blob.size, blob } as Attachment);
      summary.attachments += 1;
    }
    for (const d of data.drafts) {
      if (!accepted.has(d.caseId)) continue;
      await db.drafts.put(d as ComplaintDraft);
      summary.drafts += 1;
    }
  });
  if (includeCatalog && data.catalog) {
    const cat = data.catalog;
    await db.transaction("rw", [db.scenarios, db.rules, db.templates, db.guides, db.faqs, db.sources], async () => {
      await db.scenarios.bulkPut(cat.scenarios as Scenario[]);
      await db.rules.bulkPut(cat.rules as RiskRule[]);
      await db.templates.bulkPut(cat.templates.filter(okTemplate) as unknown as ComplaintTemplate[]);
      await db.guides.bulkPut(cat.guides.filter(okGuide) as unknown as Guide[]);
      await db.faqs.bulkPut(cat.faqs.filter(okFaq) as unknown as Faq[]);
      await db.sources.bulkPut(cat.sources.filter(okSource) as unknown as Source[]);
    });
    summary.catalog = true;
  }
  await logAudit("backup", "import", policy, `Import: ${summary.cases} ta ish, ${summary.attachments} ta fayl, ${summary.skipped} ta o‘tkazib yuborildi`);
  return summary;
}
