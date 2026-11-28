"use client";

import { useSearchParams } from "next/navigation";
import { type ReactNode, useMemo, useState } from "react";
import { Archive, ArchiveRestore, ArrowDown, ArrowUp, CopyPlus, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { Button, Callout, Card, EmptyState, Skeleton } from "@/components/ui/basic";
import { Checkbox, Input, Select, Switch, Textarea } from "@/components/ui/form";
import { ConfirmDialog, Dialog, useToast } from "@/components/ui/overlay";
import { storageMessage } from "@/lib/db/db";
import { logAudit } from "@/lib/db/repo";
import { normalizeText } from "@/lib/rules/engine";
import { sanitizeText } from "@/lib/security/sanitize";

export interface Option {
  value: string;
  label: string;
}

export interface FieldDef<T> {
  name: Extract<keyof T, string>;
  label: string;
  type: "text" | "textarea" | "number" | "select" | "multiselect" | "list" | "switch" | "date";
  options?: Option[];
  required?: boolean;
  max?: number;
  rows?: number;
  helper?: string;
  placeholder?: string;
  full?: boolean;
}

export interface CrudConfig<T extends { id: string }> {
  entity: string;
  singular: string;
  items: T[] | undefined;
  columns: { header: string; cell: (t: T) => ReactNode }[];
  fields: FieldDef<T>[];
  blank: () => T;
  label: (t: T) => string;
  searchText: (t: T) => string;
  onSave: (t: T, isNew: boolean) => Promise<void>;
  validate?: (draft: T, all: T[], isNew: boolean) => Record<string, string>;
  onDelete?: (t: T) => Promise<void>;
  canDelete?: (t: T) => boolean;
  archive?: { isArchived: (t: T) => boolean; toggle: (t: T) => T };
  duplicate?: (t: T) => T;
  filters?: { label: string; options: Option[]; test: (t: T, value: string) => boolean }[];
  toolbar?: ReactNode;
  editorExtra?: (draft: T) => ReactNode;
  emptyText: string;
}

function ListEditor({ label, value, onChange, error, helper, max = 400 }: { label: string; value: string[]; onChange: (v: string[]) => void; error?: string; helper?: string; max?: number }) {
  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= value.length) return;
    const next = [...value];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-semibold">{label}</legend>
      <div className="space-y-2">
        {value.map((item, i) => (
          <div key={i} className="flex items-start gap-1.5">
            <div className="flex-1">
              <Input label={`${label} ${i + 1}`} hideLabel value={item} maxLength={max} onChange={(e) => onChange(value.map((x, k) => (k === i ? e.target.value : x)))} />
            </div>
            <button type="button" aria-label="Yuqoriga" disabled={i === 0} onClick={() => move(i, -1)} className="grid size-11 place-items-center rounded-lg border border-line text-muted hover:bg-bg disabled:opacity-40">
              <ArrowUp className="size-4" aria-hidden />
            </button>
            <button type="button" aria-label="Pastga" disabled={i === value.length - 1} onClick={() => move(i, 1)} className="grid size-11 place-items-center rounded-lg border border-line text-muted hover:bg-bg disabled:opacity-40">
              <ArrowDown className="size-4" aria-hidden />
            </button>
            <button type="button" aria-label="O‘chirish" onClick={() => onChange(value.filter((_, k) => k !== i))} className="grid size-11 place-items-center rounded-lg border border-line text-danger hover:bg-danger-bg">
              <Trash2 className="size-4" aria-hidden />
            </button>
          </div>
        ))}
      </div>
      <Button variant="outline" size="sm" className="mt-2" onClick={() => onChange([...value, ""])} data-testid={`list-add-${label}`}>
        <Plus className="size-4" aria-hidden /> Qator qo‘shish
      </Button>
      {error ? <p role="alert" className="mt-1.5 text-[13px] font-medium text-danger">{error}</p> : helper && <p className="mt-1.5 text-[13px] text-muted">{helper}</p>}
    </fieldset>
  );
}

/** Admin demo uchun umumiy CRUD: ro'yxat, qidiruv, filtr, tahrirlash oynasi, arxiv, nusxa, o'chirish, audit. */
export function EntityCrud<T extends { id: string }>(cfg: CrudConfig<T>) {
  const toast = useToast();
  const params = useSearchParams();
  const [query, setQuery] = useState("");
  const [filterValues, setFilterValues] = useState<string[]>(() => (cfg.filters ?? []).map(() => ""));
  const [draft, setDraft] = useState<T | null>(() => (params.get("new") === "1" ? cfg.blank() : null));
  const [isNew, setIsNew] = useState(params.get("new") === "1");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [toDelete, setToDelete] = useState<T | null>(null);
  const items = useMemo(() => cfg.items ?? [], [cfg.items]);

  const shown = useMemo(() => {
    const q = normalizeText(query.trim());
    return items.filter((t) => {
      if (q && !normalizeText(cfg.searchText(t)).includes(q)) return false;
      return (cfg.filters ?? []).every((f, i) => !filterValues[i] || f.test(t, filterValues[i]));
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- cfg har renderda yangi obyekt; faqat ma'lumot o'zgarganda qayta hisoblanadi
  }, [items, query, filterValues]);

  function open(t: T, asNew: boolean) {
    setErrors({});
    setIsNew(asNew);
    setDraft(t);
  }

  function clean(t: T): T {
    const out = { ...t } as Record<string, unknown>;
    for (const f of cfg.fields) {
      const v = out[f.name];
      if (typeof v === "string") out[f.name] = sanitizeText(v, f.max ?? (f.type === "textarea" ? 8000 : 400)).trim();
      if (Array.isArray(v) && f.type === "list") out[f.name] = v.map((x) => sanitizeText(String(x), f.max ?? 400).trim()).filter(Boolean);
    }
    return out as T;
  }

  async function save() {
    if (!draft) return;
    const cleaned = clean(draft);
    const e: Record<string, string> = {};
    for (const f of cfg.fields) {
      const v = (cleaned as Record<string, unknown>)[f.name];
      if (f.required && (v === "" || v === undefined || v === null || (Array.isArray(v) && v.length === 0))) e[f.name] = "Bu maydonni to‘ldiring.";
      if (f.type === "number" && (typeof v !== "number" || !Number.isFinite(v))) e[f.name] = "Son kiriting.";
    }
    Object.assign(e, cfg.validate?.(cleaned, items, isNew) ?? {});
    setErrors(e);
    if (Object.keys(e).length > 0) return;
    setBusy(true);
    try {
      await cfg.onSave(cleaned, isNew);
      await logAudit(cfg.entity, isNew ? "create" : "update", cleaned.id, `${cfg.singular}: «${cfg.label(cleaned).slice(0, 80)}» ${isNew ? "yaratildi" : "tahrirlandi"}`);
      toast("Saqlandi. O‘zgarish shu brauzerdagi saytda darhol ko‘rinadi.");
      setDraft(null);
    } catch (err) {
      setErrors({ _form: storageMessage(err) });
    } finally {
      setBusy(false);
    }
  }

  async function toggleArchive(t: T) {
    if (!cfg.archive) return;
    const was = cfg.archive.isArchived(t);
    try {
      await cfg.onSave(cfg.archive.toggle(t), false);
      await logAudit(cfg.entity, was ? "restore" : "archive", t.id, `${cfg.singular}: «${cfg.label(t).slice(0, 80)}» ${was ? "tiklandi" : "arxivlandi"}`);
      toast(was ? "Tiklandi." : "Arxivlandi. Ochiq saytda ko‘rinmaydi.");
    } catch (err) {
      toast(storageMessage(err), "error");
    }
  }

  const set = (name: string, value: unknown) => setDraft((d) => (d ? ({ ...d, [name]: value } as T) : d));

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-3 lg:flex-row lg:items-end" role="search" aria-label="Ro‘yxatni saralash">
        <div className="relative flex-1">
          <Input label="Qidirish" hideLabel placeholder="Qidirish…" value={query} onChange={(e) => setQuery(e.target.value)} className="pl-10" data-testid={`${cfg.entity}-search`} />
          <Search className="pointer-events-none absolute top-3 left-3 size-5 text-muted" aria-hidden />
        </div>
        {(cfg.filters ?? []).map((f, i) => (
          <div key={f.label} className="lg:w-48">
            <Select label={f.label} hideLabel value={filterValues[i]} onChange={(e) => setFilterValues((p) => p.map((x, k) => (k === i ? e.target.value : x)))}>
              <option value="">{f.label}: barchasi</option>
              {f.options.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </Select>
          </div>
        ))}
        <div className="flex flex-wrap gap-2">
          {cfg.toolbar}
          <Button onClick={() => open(cfg.blank(), true)} data-testid={`${cfg.entity}-add`}>
            <Plus className="size-4" aria-hidden /> Qo‘shish
          </Button>
        </div>
      </div>

      {cfg.items === undefined ? (
        <Skeleton className="h-64" />
      ) : shown.length === 0 ? (
        <EmptyState title={items.length === 0 ? cfg.emptyText : "Mos yozuv topilmadi"} text={items.length === 0 ? undefined : "Qidiruv yoki filtrni o‘zgartiring."} />
      ) : (
        <Card pad={false} className="overflow-hidden">
          {/* Mobil (<768px): har bir qator karta ko'rinishida; DOM bitta, faqat CSS o'zgaradi. */}
          <div className="md:overflow-x-auto">
            <table className="w-full text-left text-sm max-md:block md:min-w-[720px]" data-testid={`${cfg.entity}-table`}>
              <thead className="border-b border-line bg-bg text-xs text-muted uppercase max-md:hidden">
                <tr>
                  {cfg.columns.map((c) => (
                    <th key={c.header} scope="col" className="px-4 py-3 font-bold">
                      {c.header}
                    </th>
                  ))}
                  <th scope="col" className="px-4 py-3 text-right font-bold">
                    Amallar
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line max-md:block max-md:space-y-2 max-md:divide-y-0 max-md:p-2">
                {shown.map((t) => {
                  const archived = cfg.archive?.isArchived(t) ?? false;
                  return (
                    <tr key={t.id} className={`${archived ? "bg-bg/60 text-muted" : ""} max-md:grid max-md:grid-cols-2 max-md:gap-x-3 max-md:gap-y-1.5 max-md:rounded-xl max-md:border max-md:border-line max-md:p-3`} data-testid={`${cfg.entity}-row`} data-id={t.id}>
                      {cfg.columns.map((c, i) => (
                        <td key={c.header} className={`max-w-[320px] px-4 py-3 align-top break-words max-md:block max-md:max-w-none max-md:min-w-0 max-md:p-0 max-md:text-[13px] ${i === 0 ? "max-md:col-span-2 max-md:text-[15px]" : ""}`}>
                          {i > 0 && (
                            <span className="block text-[10.5px] font-bold tracking-wide text-muted uppercase md:hidden" aria-hidden>
                              {c.header}
                            </span>
                          )}
                          {c.cell(t)}
                        </td>
                      ))}
                      <td className="px-4 py-2 align-top max-md:col-span-2 max-md:block max-md:border-t max-md:border-line max-md:p-0 max-md:pt-1">
                        <div className="flex justify-end gap-1 max-md:justify-start">
                          <button type="button" aria-label={`Tahrirlash: ${cfg.label(t)}`} title="Tahrirlash" onClick={() => open(t, false)} className="grid size-10 place-items-center rounded-lg text-ink hover:bg-tint" data-testid={`${cfg.entity}-edit`}>
                            <Pencil className="size-4" aria-hidden />
                          </button>
                          {cfg.duplicate && (
                            <button type="button" aria-label={`Nusxa olish: ${cfg.label(t)}`} title="Nusxa olish" onClick={() => open(cfg.duplicate!(t), true)} className="grid size-10 place-items-center rounded-lg text-ink hover:bg-tint">
                              <CopyPlus className="size-4" aria-hidden />
                            </button>
                          )}
                          {cfg.archive && (
                            <button type="button" aria-label={`${archived ? "Tiklash" : "Arxivlash"}: ${cfg.label(t)}`} title={archived ? "Tiklash" : "Arxivlash"} onClick={() => toggleArchive(t)} className="grid size-10 place-items-center rounded-lg text-ink hover:bg-tint" data-testid={`${cfg.entity}-archive`}>
                              {archived ? <ArchiveRestore className="size-4" aria-hidden /> : <Archive className="size-4" aria-hidden />}
                            </button>
                          )}
                          {cfg.onDelete && (cfg.canDelete?.(t) ?? true) && (
                            <button type="button" aria-label={`O‘chirish: ${cfg.label(t)}`} title="O‘chirish" onClick={() => setToDelete(t)} className="grid size-10 place-items-center rounded-lg text-danger hover:bg-danger-bg" data-testid={`${cfg.entity}-delete`}>
                              <Trash2 className="size-4" aria-hidden />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="border-t border-line px-4 py-2 text-xs text-muted">
            {shown.length} / {items.length} ta yozuv
          </p>
        </Card>
      )}

      <Dialog
        open={draft !== null}
        onClose={() => setDraft(null)}
        title={`${isNew ? "Yangi" : "Tahrirlash"}: ${cfg.singular}`}
        wide
        testId={`${cfg.entity}-editor`}
        footer={
          <>
            <Button variant="outline" onClick={() => setDraft(null)}>
              Bekor qilish
            </Button>
            <Button onClick={save} loading={busy} data-testid={`${cfg.entity}-save`}>
              Saqlash
            </Button>
          </>
        }
      >
        {draft && (
          <div className="space-y-5">
            {errors._form && (
              <Callout tone="danger" role="alert">
                {errors._form}
              </Callout>
            )}
            <div className="grid gap-4 sm:grid-cols-2">
              {cfg.fields.map((f) => {
                const v = (draft as Record<string, unknown>)[f.name];
                const common = { label: f.label, error: errors[f.name], helper: f.helper, required: f.required };
                const wide = f.full || f.type === "textarea" || f.type === "list" || f.type === "multiselect";
                let control: ReactNode;
                if (f.type === "textarea") control = <Textarea {...common} rows={f.rows ?? 4} value={String(v ?? "")} maxLength={f.max ?? 8000} placeholder={f.placeholder} onChange={(e) => set(f.name, e.target.value)} data-testid={`f-${f.name}`} />;
                else if (f.type === "select")
                  control = (
                    <Select {...common} value={String(v ?? "")} onChange={(e) => set(f.name, e.target.value)} data-testid={`f-${f.name}`}>
                      {f.options?.map((o) => (
                        <option key={o.value} value={o.value}>
                          {o.label}
                        </option>
                      ))}
                    </Select>
                  );
                else if (f.type === "switch") control = <Switch label={f.label} checked={Boolean(v)} onChange={(c) => set(f.name, c)} id={`f-${f.name}`} />;
                else if (f.type === "list") control = <ListEditor label={f.label} value={Array.isArray(v) ? (v as string[]) : []} onChange={(n) => set(f.name, n)} error={errors[f.name]} helper={f.helper} max={f.max} />;
                else if (f.type === "multiselect") {
                  const arr = Array.isArray(v) ? (v as string[]) : [];
                  control = (
                    <fieldset>
                      <legend className="mb-1 text-sm font-semibold">{f.label}</legend>
                      <div className="grid gap-x-4 sm:grid-cols-2">
                        {f.options?.map((o) => (
                          <Checkbox key={o.value} label={o.label} checked={arr.includes(o.value)} onChange={(e) => set(f.name, e.target.checked ? [...arr, o.value] : arr.filter((x) => x !== o.value))} />
                        ))}
                      </div>
                      {f.helper && <p className="text-[13px] text-muted">{f.helper}</p>}
                      {errors[f.name] && <p role="alert" className="text-[13px] font-medium text-danger">{errors[f.name]}</p>}
                    </fieldset>
                  );
                } else if (f.type === "number") control = <Input {...common} type="number" value={typeof v === "number" && Number.isFinite(v) ? v : ""} onChange={(e) => set(f.name, e.target.value === "" ? Number.NaN : Number(e.target.value))} data-testid={`f-${f.name}`} />;
                else control = <Input {...common} type={f.type === "date" ? "date" : "text"} value={String(v ?? "")} maxLength={f.max ?? 400} placeholder={f.placeholder} onChange={(e) => set(f.name, e.target.value)} data-testid={`f-${f.name}`} />;
                return (
                  <div key={f.name} className={wide ? "sm:col-span-2" : undefined}>
                    {control}
                  </div>
                );
              })}
            </div>
            {cfg.editorExtra?.(draft)}
          </div>
        )}
      </Dialog>

      <ConfirmDialog
        open={toDelete !== null}
        onClose={() => setToDelete(null)}
        danger
        title="O‘chirasizmi?"
        confirmLabel="O‘chirish"
        text={<>«{toDelete ? cfg.label(toDelete) : ""}» butunlay o‘chiriladi. Qayta tiklab bo‘lmaydi.</>}
        onConfirm={async () => {
          if (!toDelete || !cfg.onDelete) return;
          try {
            await cfg.onDelete(toDelete);
            await logAudit(cfg.entity, "delete", toDelete.id, `${cfg.singular} o‘chirildi`);
            toast("O‘chirildi.");
          } catch (err) {
            toast(storageMessage(err), "error");
          }
          setToDelete(null);
        }}
      />
    </div>
  );
}

export function AdminHeader({ title, text, actions }: { title: string; text: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        <p className="mt-1 max-w-3xl text-sm text-muted">{text}</p>
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

/** "Boshlang'ich holatga qaytarish" tugmasi — tasdiq bilan. */
export function ResetButton({ label, text, onReset, testId }: { label: string; text: string; onReset: () => Promise<void>; testId?: string }) {
  const toast = useToast();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)} data-testid={testId}>
        {label}
      </Button>
      <ConfirmDialog
        open={open}
        onClose={() => setOpen(false)}
        danger
        title={label}
        confirmLabel="Ha, qaytarish"
        text={text}
        onConfirm={async () => {
          try {
            await onReset();
            toast("Boshlang‘ich holatga qaytarildi.");
          } catch (err) {
            toast(storageMessage(err), "error");
          }
          setOpen(false);
        }}
      />
    </>
  );
}
