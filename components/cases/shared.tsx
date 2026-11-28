"use client";

import { useState, useSyncExternalStore } from "react";
import { Archive, ClipboardCheck, FolderOpen, Pencil } from "lucide-react";
import type { CaseStatus } from "@/types/domain";
import { Badge, Button, Callout } from "@/components/ui/basic";
import { Checkbox } from "@/components/ui/form";
import { Dialog, useToast } from "@/components/ui/overlay";
import { type BackupFile, parseBackup } from "@/lib/db/backup-schema";
import { exportBackup, importBackup } from "@/lib/db/backup";
import { storageMessage } from "@/lib/db/db";
import { STATUS_LABEL, downloadBlob, todayIsoDate } from "@/lib/format";

const subscribe = () => () => {};
/** Server renderida false, brauzerda true. localStorage/IndexedDB ga bog'liq qismlar uchun. */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}

const STATUS_META: Record<CaseStatus, { tone: "neutral" | "primary" | "success"; icon: React.ReactNode }> = {
  draft: { tone: "neutral", icon: <Pencil className="size-3.5" aria-hidden /> },
  collecting: { tone: "primary", icon: <FolderOpen className="size-3.5" aria-hidden /> },
  ready: { tone: "success", icon: <ClipboardCheck className="size-3.5" aria-hidden /> },
  closed: { tone: "neutral", icon: <Archive className="size-3.5" aria-hidden /> },
};

export function StatusBadge({ status }: { status: CaseStatus }) {
  const m = STATUS_META[status];
  return (
    <Badge tone={m.tone} icon={m.icon}>
      {STATUS_LABEL[status]}
    </Badge>
  );
}

export async function downloadBackup(caseIds: string[] | undefined, scope: "cases" | "full"): Promise<void> {
  const blob = await exportBackup({ caseIds, scope });
  downloadBlob(blob, `dalilbox-${scope === "full" ? "toliq" : caseIds?.length === 1 ? "ish" : "ishlar"}-${todayIsoDate()}.json`);
}

const MAX_IMPORT_BYTES = 80 * 1024 * 1024;

/** Zaxira faylni tekshiradi, mazmunini ko'rsatadi va foydalanuvchi tasdig'idan keyingina yozadi. */
export function ImportDialog({ open, onClose, allowCatalog }: { open: boolean; onClose: () => void; allowCatalog?: boolean }) {
  const toast = useToast();
  const [data, setData] = useState<BackupFile | null>(null);
  const [error, setError] = useState("");
  const [overwrite, setOverwrite] = useState(false);
  const [withCatalog, setWithCatalog] = useState(false);
  const [busy, setBusy] = useState(false);

  function close() {
    setData(null);
    setError("");
    setOverwrite(false);
    setWithCatalog(false);
    onClose();
  }

  async function onFile(file: File | undefined) {
    setData(null);
    setError("");
    if (!file) return;
    if (file.size > MAX_IMPORT_BYTES) return setError("Fayl juda katta (80 MB dan ortiq).");
    const parsed = parseBackup(await file.text());
    if (!parsed.ok) return setError(parsed.error);
    setData(parsed.data);
  }

  async function confirm() {
    if (!data) return;
    setBusy(true);
    try {
      const s = await importBackup(data, overwrite ? "overwrite" : "skip", Boolean(allowCatalog && withCatalog));
      toast(`Import qilindi: ${s.cases} ta ish, ${s.attachments} ta fayl${s.skipped ? `, ${s.skipped} tasi o‘tkazib yuborildi` : ""}${s.catalog ? ", katalog yangilandi" : ""}.`);
      close();
    } catch (e) {
      setError(storageMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog
      open={open}
      onClose={close}
      title="Zaxira nusxadan tiklash (import)"
      testId="import-dialog"
      footer={
        <>
          <Button variant="outline" onClick={close}>
            Bekor qilish
          </Button>
          <Button onClick={confirm} disabled={!data} loading={busy} data-testid="import-confirm">
            Import qilish
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div>
          <label htmlFor="import-file" className="mb-1.5 block text-sm font-semibold">
            DalilBox zaxira fayli (.json)
          </label>
          <input id="import-file" data-testid="import-file" type="file" accept="application/json,.json" onChange={(e) => onFile(e.target.files?.[0])} className="block w-full rounded-xl border border-line bg-surface p-2 text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-tint file:px-3 file:py-2 file:font-semibold file:text-primary-dark" />
        </div>
        {error && (
          <Callout tone="danger" role="alert">
            <span data-testid="import-error">{error}</span>
          </Callout>
        )}
        {data && (
          <>
            <Callout tone="success" title="Fayl tekshirildi">
              <span data-testid="import-summary">
                {data.cases.length} ta ish, {data.attachments.length} ta dalil fayli, {data.drafts.length} ta qoralama. Versiya: {data.schemaVersion}.
              </span>
            </Callout>
            <Checkbox checked={overwrite} onChange={(e) => setOverwrite(e.target.checked)} label="Bir xil ID li mavjud ishlarning ustidan yozilsin (belgilanmasa, ular o‘tkazib yuboriladi)" />
            {allowCatalog && data.catalog && <Checkbox checked={withCatalog} onChange={(e) => setWithCatalog(e.target.checked)} label="Katalog (holatlar, qoidalar, shablonlar, qo‘llanmalar, manbalar) ham yangilansin" />}
          </>
        )}
        <p className="text-xs text-muted">Import faqat shu brauzerdagi ma’lumotlarni o‘zgartiradi. Fayl hech qayerga yuborilmaydi.</p>
      </div>
    </Dialog>
  );
}
