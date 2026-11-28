"use client";

import { useState } from "react";
import { CalendarClock, Download, Paperclip, Pencil, Plus, Trash2 } from "lucide-react";
import type { Attachment, CaseEvent, CaseRecord } from "@/types/domain";
import { Button, ButtonLink, Callout, Card, EmptyState } from "@/components/ui/basic";
import { Checkbox, FileDrop, Input, Textarea } from "@/components/ui/form";
import { ConfirmDialog, Dialog, useToast } from "@/components/ui/overlay";
import { Lightbox, Thumb } from "@/components/common/Files";
import { ResultView } from "@/features/checks/ResultView";
import { db, storageMessage } from "@/lib/db/db";
import { addAttachment, logAudit, removeAttachment, saveThumb, setCaseStatus, updateCase } from "@/lib/db/repo";
import { useSources } from "@/lib/db/hooks";
import { downloadBlob, fmtBytes, fmtDate, fmtDateTime } from "@/lib/format";
import { MAX_FILE_LABEL, newId, safeFileName, sanitizeText, validateFile } from "@/lib/security/sanitize";

/* ---------- Voqealar ---------- */

const BLANK_EVENT: CaseEvent = { id: "", date: "", title: "", description: "", attachmentIds: [], sourceType: "user" };

export function EventsPanel({ record, attachments }: { record: CaseRecord; attachments: Attachment[] }) {
  const toast = useToast();
  const [editing, setEditing] = useState<CaseEvent | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [toDelete, setToDelete] = useState<CaseEvent | null>(null);
  const events = [...record.events].sort((a, b) => a.date.localeCompare(b.date));

  async function persist(next: CaseEvent[], summary: string) {
    try {
      await updateCase(record.id, { events: next }, summary);
      return true;
    } catch (e) {
      toast(storageMessage(e), "error");
      return false;
    }
  }

  async function save() {
    if (!editing) return;
    const e: Record<string, string> = {};
    if (!editing.date || Number.isNaN(Date.parse(editing.date))) e.date = "Sanani kiriting.";
    if (!editing.title.trim()) e.title = "Voqea nomini kiriting.";
    setErrors(e);
    if (Object.keys(e).length) return;
    const clean: CaseEvent = { ...editing, title: sanitizeText(editing.title, 200).trim(), description: sanitizeText(editing.description, 2000) };
    const next = editing.id ? record.events.map((x) => (x.id === editing.id ? clean : x)) : [...record.events, { ...clean, id: newId("ev") }];
    if (await persist(next, editing.id ? "Voqea tahrirlandi" : "Voqea qo‘shildi")) {
      toast("Voqea saqlandi.");
      setEditing(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted">Voqealarni sanasi bilan yozing — «nima, qachon bo‘ldi?» degan savolga shu ro‘yxat javob beradi.</p>
        <Button
          size="sm"
          onClick={() => {
            setErrors({});
            setEditing(BLANK_EVENT);
          }}
          data-testid="event-add"
        >
          <Plus className="size-4" aria-hidden /> Voqea qo‘shish
        </Button>
      </div>
      {events.length === 0 ? (
        <EmptyState icon={<CalendarClock className="size-6" aria-hidden />} title="Voqealar hali yo‘q" text="Birinchi voqeani qo‘shing: masalan, buyurtma berilgan yoki to‘lov qilingan sana." />
      ) : (
        <ol className="space-y-3 border-l-2 border-line pl-5" data-testid="timeline">
          {events.map((ev) => (
            <li key={ev.id} className="relative" data-testid="timeline-item">
              <span className="absolute top-2 -left-[27px] size-3 rounded-full border-2 border-surface bg-primary" aria-hidden />
              <Card>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-primary">{fmtDateTime(ev.date)}</p>
                    <p className="font-semibold break-words">{ev.title}</p>
                    {ev.description && <p className="mt-1 text-sm whitespace-pre-wrap text-muted">{ev.description}</p>}
                    {ev.attachmentIds.length > 0 && (
                      <p className="mt-2 flex flex-wrap items-center gap-1.5 text-xs text-muted">
                        <Paperclip className="size-3.5" aria-hidden />
                        {ev.attachmentIds.map((id) => attachments.find((a) => a.id === id)?.displaySafeName ?? "o‘chirilgan fayl").join(", ")}
                      </p>
                    )}
                  </div>
                  <div className="flex shrink-0 gap-1">
                    <button
                      type="button"
                      aria-label="Voqeani tahrirlash"
                      className="grid size-10 place-items-center rounded-lg text-muted hover:bg-bg"
                      onClick={() => {
                        setErrors({});
                        setEditing(ev);
                      }}
                    >
                      <Pencil className="size-4" aria-hidden />
                    </button>
                    <button type="button" aria-label="Voqeani o‘chirish" className="grid size-10 place-items-center rounded-lg text-danger hover:bg-danger-bg" onClick={() => setToDelete(ev)} data-testid="event-delete">
                      <Trash2 className="size-4" aria-hidden />
                    </button>
                  </div>
                </div>
              </Card>
            </li>
          ))}
        </ol>
      )}

      <Dialog
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={editing?.id ? "Voqeani tahrirlash" : "Yangi voqea"}
        testId="event-dialog"
        footer={
          <>
            <Button variant="outline" onClick={() => setEditing(null)}>
              Bekor qilish
            </Button>
            <Button onClick={save} data-testid="event-save">
              Saqlash
            </Button>
          </>
        }
      >
        {editing && (
          <div className="space-y-4">
            <Input label="Sana" type="date" value={editing.date.slice(0, 10)} onChange={(e) => setEditing({ ...editing, date: e.target.value })} error={errors.date} required data-testid="event-date" />
            <Input label="Nima bo‘ldi?" value={editing.title} onChange={(e) => setEditing({ ...editing, title: e.target.value })} error={errors.title} maxLength={200} required data-testid="event-title" />
            <Textarea label="Tafsilot (ixtiyoriy)" rows={3} value={editing.description} onChange={(e) => setEditing({ ...editing, description: e.target.value })} maxLength={2000} />
            {attachments.length > 0 && (
              <fieldset>
                <legend className="mb-1 text-sm font-semibold">Bog‘liq dalillar</legend>
                {attachments.map((a) => (
                  <Checkbox
                    key={a.id}
                    label={a.displaySafeName}
                    checked={editing.attachmentIds.includes(a.id)}
                    onChange={(e) => setEditing({ ...editing, attachmentIds: e.target.checked ? [...editing.attachmentIds, a.id] : editing.attachmentIds.filter((x) => x !== a.id) })}
                  />
                ))}
              </fieldset>
            )}
          </div>
        )}
      </Dialog>
      <ConfirmDialog
        open={toDelete !== null}
        onClose={() => setToDelete(null)}
        danger
        title="Voqeani o‘chirasizmi?"
        confirmLabel="O‘chirish"
        text={<>«{toDelete?.title}» voqeasi ketma-ketlikdan olib tashlanadi.</>}
        onConfirm={async () => {
          if (toDelete && (await persist(record.events.filter((x) => x.id !== toDelete.id), "Voqea o‘chirildi"))) toast("Voqea o‘chirildi.");
          setToDelete(null);
        }}
      />
    </div>
  );
}

/* ---------- Dalillar ---------- */

export function EvidencePanel({ record, attachments }: { record: CaseRecord; attachments: Attachment[] }) {
  const toast = useToast();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState<Attachment | null>(null);
  const [toDelete, setToDelete] = useState<Attachment | null>(null);

  async function upload(files: File[]) {
    setError("");
    setBusy(true);
    let added = 0;
    try {
      for (const f of files) {
        const err = await validateFile(f);
        if (err) {
          setError(`${f.name}: ${err}`);
          continue;
        }
        await addAttachment(record.id, f);
        added += 1;
      }
      if (added > 0) toast(`${added} ta fayl shu qurilmada saqlandi.`);
    } catch (e) {
      setError(storageMessage(e));
    } finally {
      setBusy(false);
    }
  }

  const [viewing, setViewing] = useState<Attachment | null>(null);

  async function saveMeta() {
    if (!editing) return;
    try {
      await db.attachments.update(editing.id, {
        displaySafeName: safeFileName(editing.displaySafeName),
        fileDate: editing.fileDate || undefined,
        sourceDescription: sanitizeText(editing.sourceDescription ?? "", 200) || undefined,
        note: sanitizeText(editing.note ?? "", 500) || undefined,
      });
      await logAudit("attachment", "update", editing.id, "Dalil tavsifi yangilandi");
      toast("Dalil tavsifi saqlandi.");
      setEditing(null);
    } catch (e) {
      toast(storageMessage(e), "error");
    }
  }

  return (
    <div className="space-y-4">
      <FileDrop label={busy ? "Saqlanmoqda…" : "Dalil fayllarini tanlang yoki shu yerga tashlang"} hint={`PNG, JPG, WebP yoki PDF · har biri eng ko‘pi ${MAX_FILE_LABEL} · faqat shu qurilmada saqlanadi`} accept="image/png,image/jpeg,image/webp,application/pdf" multiple onFiles={upload} testId="evidence-file" />
      {error && (
        <Callout tone="danger" role="alert">
          <span data-testid="file-error">{error}</span>
        </Callout>
      )}
      {attachments.length === 0 ? (
        <EmptyState icon={<Paperclip className="size-6" aria-hidden />} title="Dalil fayllari yo‘q" text="Skrinshot, chek yoki yozishma rasmlarini qo‘shing. Asl fayl o‘zgartirilmaydi." />
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4" data-testid="evidence-list">
          {attachments.map((a) => (
            <li key={a.id} data-testid="evidence-item" className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-card">
              <button type="button" onClick={() => setViewing(a)} aria-label={`Ko‘rish: ${a.displaySafeName}`} className="block w-full focus-visible:outline-2 focus-visible:-outline-offset-2" data-testid="thumb-open">
                <Thumb blob={a.blob} thumb={a.thumb} mime={a.mimeType} name={a.displaySafeName} className="h-32 w-full rounded-none border-0 border-b" onThumb={(t) => void saveThumb(a.id, t)} />
              </button>
              <div className="flex min-w-0 flex-1 flex-col gap-1 p-2.5">
                <p className="truncate text-[13px] font-semibold" title={a.displaySafeName}>
                  {a.displaySafeName}
                </p>
                <p className="truncate text-[11.5px] text-muted">
                  {a.mimeType === "application/pdf" ? "PDF" : a.mimeType.replace("image/", "").toUpperCase()} · {fmtBytes(a.bytes)}
                  {a.fileDate ? ` · ${fmtDate(a.fileDate)}` : ""}
                </p>
                {a.sourceDescription && (
                  <p className="truncate text-[11.5px] text-muted" title={a.sourceDescription}>
                    Manba: {a.sourceDescription}
                  </p>
                )}
                <p className="sr-only">Qo‘shilgan: {fmtDateTime(a.createdAt)}</p>
                <div className="mt-auto flex flex-wrap gap-0.5 pt-1">
                  <button type="button" onClick={() => setEditing(a)} className="inline-grid size-9 place-items-center rounded-lg text-muted hover:bg-tint hover:text-primary" aria-label={`Tavsifni tahrirlash: ${a.displaySafeName}`} title="Tavsif" data-testid="evidence-edit">
                    <Pencil className="size-4" aria-hidden />
                  </button>
                  <button type="button" onClick={() => downloadBlob(a.blob, a.displaySafeName)} className="inline-grid size-9 place-items-center rounded-lg text-muted hover:bg-tint hover:text-primary" aria-label={`Yuklab olish: ${a.displaySafeName}`} title="Yuklab olish">
                    <Download className="size-4" aria-hidden />
                  </button>
                  <button type="button" onClick={() => setToDelete(a)} className="inline-grid size-9 place-items-center rounded-lg text-muted hover:bg-danger-bg hover:text-danger" aria-label={`O‘chirish: ${a.displaySafeName}`} title="O‘chirish" data-testid="evidence-delete">
                    <Trash2 className="size-4" aria-hidden />
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      {viewing && <Lightbox blob={viewing.blob} name={viewing.displaySafeName} mime={viewing.mimeType} onClose={() => setViewing(null)} />}
      <Dialog
        open={editing !== null}
        onClose={() => setEditing(null)}
        title="Dalil tavsifi"
        footer={
          <>
            <Button variant="outline" onClick={() => setEditing(null)}>
              Bekor qilish
            </Button>
            <Button onClick={saveMeta} data-testid="evidence-save">
              Saqlash
            </Button>
          </>
        }
      >
        {editing && (
          <div className="space-y-4">
            <Input label="Ko‘rinadigan nom" value={editing.displaySafeName} onChange={(e) => setEditing({ ...editing, displaySafeName: e.target.value })} maxLength={120} data-testid="evidence-name" />
            <Input label="Fayl sanasi" type="date" value={editing.fileDate ?? ""} onChange={(e) => setEditing({ ...editing, fileDate: e.target.value })} />
            <Input label="Manbasi (siz aytgan)" value={editing.sourceDescription ?? ""} onChange={(e) => setEditing({ ...editing, sourceDescription: e.target.value })} maxLength={200} />
            <Textarea label="Izoh" rows={3} value={editing.note ?? ""} onChange={(e) => setEditing({ ...editing, note: e.target.value })} maxLength={500} />
            <p className="text-xs text-muted">Faqat tavsif o‘zgaradi. Asl fayl mazmuni tahrirlanmaydi.</p>
          </div>
        )}
      </Dialog>
      <ConfirmDialog
        open={toDelete !== null}
        onClose={() => setToDelete(null)}
        danger
        title="Dalil faylini o‘chirasizmi?"
        confirmLabel="O‘chirish"
        text={<>«{toDelete?.displaySafeName}» fayli shu qurilmadan o‘chiriladi. Qayta tiklab bo‘lmaydi.</>}
        onConfirm={async () => {
          if (toDelete) {
            try {
              await removeAttachment(toDelete);
              toast("Fayl o‘chirildi.");
            } catch (e) {
              toast(storageMessage(e), "error");
            }
          }
          setToDelete(null);
        }}
      />
    </div>
  );
}

/* ---------- Tekshiruv qaydlari ---------- */

export function NotesPanel({ record }: { record: CaseRecord }) {
  const sources = useSources();
  const toast = useToast();
  const [toDelete, setToDelete] = useState<string | null>(null);
  const KIND: Record<string, string> = { message: "Xabar tekshiruvi", url: "Havola tekshiruvi", qr: "QR tekshiruvi", receipt: "Chek solishtiruvi", scenario: "Holat formasi tekshiruvi" };

  if (record.observations.length === 0) {
    return <EmptyState title="Tekshiruv qaydlari yo‘q" text="Tekshiruv markazida natijani «Dalillarimga qo‘shish» orqali shu ishga biriktirishingiz mumkin." action={<ButtonLink href="/tekshiruv">Tekshiruv markazi</ButtonLink>} />;
  }
  return (
    <div className="space-y-4">
      <Callout tone="warning">Bu qaydlar qoidaviy tekshiruv natijasi. Ular bank tasdig‘i yoki rasmiy xulosa emas.</Callout>
      {[...record.observations].reverse().map((o) => (
        <div key={o.id} className="space-y-2" data-testid="observation">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-semibold">
              {KIND[o.result.kind]} · {fmtDateTime(o.createdAt)}
            </p>
            <Button variant="ghost" size="sm" className="text-danger" onClick={() => setToDelete(o.id)}>
              <Trash2 className="size-4" aria-hidden /> Qaydni o‘chirish
            </Button>
          </div>
          <p className="rounded-xl border border-line bg-bg px-3 py-2 text-sm break-words text-muted">Kiritilgan ma’lumot: {o.inputSummary}</p>
          <ResultView result={o.result} sources={sources} />
        </div>
      ))}
      <ConfirmDialog
        open={toDelete !== null}
        onClose={() => setToDelete(null)}
        danger
        title="Qaydni o‘chirasizmi?"
        confirmLabel="O‘chirish"
        text="Tekshiruv qaydi ishdan olib tashlanadi."
        onConfirm={async () => {
          try {
            await updateCase(record.id, { observations: record.observations.filter((x) => x.id !== toDelete) }, "Tekshiruv qaydi o‘chirildi");
            toast("Qayd o‘chirildi.");
          } catch (e) {
            toast(storageMessage(e), "error");
          }
          setToDelete(null);
        }}
      />
    </div>
  );
}

/* ---------- Checklist ---------- */

export function ChecklistPanel({ record, attachmentCount }: { record: CaseRecord; attachmentCount: number }) {
  const toast = useToast();
  const [label, setLabel] = useState("");
  const done = record.checklist.filter((c) => c.done).length;
  const missing = record.checklist.filter((c) => !c.done);
  const allDone = record.checklist.length > 0 && missing.length === 0;

  async function persist(next: CaseRecord["checklist"]) {
    try {
      await updateCase(record.id, { checklist: next });
    } catch (e) {
      toast(storageMessage(e), "error");
    }
  }

  return (
    <div className="space-y-4">
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-bold">Dalillar ro‘yxati</h3>
          <p className="text-sm font-semibold" data-testid="checklist-progress">
            {done} / {record.checklist.length} tayyor · {attachmentCount} ta fayl biriktirilgan
          </p>
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-line" role="progressbar" aria-valuemin={0} aria-valuemax={record.checklist.length} aria-valuenow={done} aria-label="Dalillar tayyorligi">
          <div className="h-full rounded-full bg-success-solid transition-all duration-200" style={{ width: `${record.checklist.length ? (done / record.checklist.length) * 100 : 0}%` }} />
        </div>
        {record.checklist.length === 0 ? (
          <p className="mt-3 text-sm text-muted">Ro‘yxat bo‘sh. Quyida o‘z bandingizni qo‘shing.</p>
        ) : (
          <ul className="mt-2 divide-y divide-line">
            {record.checklist.map((c) => (
              <li key={c.id} className="flex items-center justify-between gap-2" data-testid="checklist-item">
                <Checkbox label={<span className={c.done ? "text-muted line-through" : ""}>{c.label}</span>} checked={c.done} onChange={(e) => persist(record.checklist.map((x) => (x.id === c.id ? { ...x, done: e.target.checked } : x)))} />
                <button type="button" aria-label={`«${c.label}» bandini o‘chirish`} className="grid size-9 shrink-0 place-items-center rounded-lg text-muted hover:bg-bg" onClick={() => persist(record.checklist.filter((x) => x.id !== c.id))}>
                  <Trash2 className="size-4" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        )}
        <form
          className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-end"
          onSubmit={(e) => {
            e.preventDefault();
            const v = sanitizeText(label, 200).trim();
            if (!v) return;
            void persist([...record.checklist, { id: newId("chk"), label: v, done: false }]);
            setLabel("");
          }}
        >
          <div className="flex-1">
            <Input label="O‘z bandingiz" value={label} onChange={(e) => setLabel(e.target.value)} maxLength={200} placeholder="Masalan: kuryer bilan yozishma" data-testid="checklist-new" />
          </div>
          <Button type="submit" variant="outline" data-testid="checklist-add">
            <Plus className="size-4" aria-hidden /> Qo‘shish
          </Button>
        </form>
      </Card>

      {missing.length > 0 ? (
        <Callout tone="warning" title={`${missing.length} ta dalil yetishmayapti`}>
          <ul className="list-disc pl-4">
            {missing.map((m) => (
              <li key={m.id}>{m.label}</li>
            ))}
          </ul>
        </Callout>
      ) : (
        allDone && <Callout tone="success" title="Ro‘yxatdagi barcha dalillar belgilangan" />
      )}

      <div className="flex flex-wrap gap-2">
        <ButtonLink href={`/murojaat?case=${record.id}`} data-testid="to-complaint">
          Murojaat tayyorlash
        </ButtonLink>
        {allDone && record.status !== "ready" && record.status !== "closed" && (
          <Button variant="outline" onClick={() => setCaseStatus(record, "ready").then(() => toast("Status «Murojaatga tayyor» ga o‘zgartirildi."))}>
            «Murojaatga tayyor» deb belgilash
          </Button>
        )}
      </div>
    </div>
  );
}
