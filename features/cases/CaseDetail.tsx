"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { CalendarClock, ChevronDown, ClipboardCheck, Download, FileDown, FolderOpen, ListChecks, MoreHorizontal, Paperclip, Pencil, ScanLine, Trash2 } from "lucide-react";
import type { CaseRecord, CaseStatus, OwnerRole } from "@/types/domain";
import { Breadcrumbs, Button, ButtonLink, Callout, Card, Container, DemoBadge, EmptyState, Skeleton } from "@/components/ui/basic";
import { Input, Select, Textarea } from "@/components/ui/form";
import { ConfirmDialog, Tabs, useToast } from "@/components/ui/overlay";
import { StatusBadge, downloadBackup } from "@/components/cases/shared";
import { ChecklistPanel, EventsPanel, EvidencePanel, NotesPanel } from "@/features/cases/CasePanels";
import { useAttachments, useCase, useScenarios } from "@/lib/db/hooks";
import { deleteCase, setCaseStatus, updateCase } from "@/lib/db/repo";
import { storageMessage } from "@/lib/db/db";
import { ROLE_LABEL, STATUS_LABEL, STATUS_ORDER, fmtDate, fmtDateTime } from "@/lib/format";
import { formatAmount, parseAmount } from "@/lib/receipt/compare";
import { sanitizeText } from "@/lib/security/sanitize";

interface EditState {
  title: string;
  ownerRole: OwnerRole;
  scenarioId: string;
  description: string;
  amount: string;
  purchaseDate: string;
  sellerName: string;
  sellerContact: string;
}

function toEdit(c: CaseRecord): EditState {
  return {
    title: c.title,
    ownerRole: c.ownerRole,
    scenarioId: c.scenarioId,
    description: c.description,
    amount: c.amount !== undefined ? formatAmount(c.amount) : "",
    purchaseDate: c.purchaseDate ?? "",
    sellerName: c.sellerName ?? "",
    sellerContact: c.sellerContact ?? "",
  };
}

function Overview({ record, startEditing }: { record: CaseRecord; startEditing: boolean }) {
  const scenarios = useScenarios(true);
  const toast = useToast();
  const [edit, setEdit] = useState<EditState | null>(startEditing ? toEdit(record) : null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const scenario = scenarios.find((s) => s.id === record.scenarioId);
  const other = record.ownerRole === "seller" ? "Xaridor" : "Sotuvchi";

  async function save() {
    if (!edit) return;
    const e: Record<string, string> = {};
    if (!edit.title.trim()) e.title = "Sarlavhani kiriting.";
    if (edit.amount.trim() && !Number.isFinite(parseAmount(edit.amount))) e.amount = "Summani to‘g‘ri kiriting.";
    if (edit.purchaseDate && Number.isNaN(Date.parse(edit.purchaseDate))) e.purchaseDate = "Sanani to‘g‘ri kiriting.";
    setErrors(e);
    if (Object.keys(e).length) return;
    try {
      const amount = parseAmount(edit.amount);
      await updateCase(
        record.id,
        {
          title: sanitizeText(edit.title, 160).trim(),
          ownerRole: edit.ownerRole,
          scenarioId: edit.scenarioId,
          description: sanitizeText(edit.description, 5000),
          amount: Number.isFinite(amount) ? amount : undefined,
          purchaseDate: edit.purchaseDate || undefined,
          sellerName: sanitizeText(edit.sellerName, 160).trim() || undefined,
          sellerContact: sanitizeText(edit.sellerContact, 160).trim() || undefined,
        },
        "Ish ma’lumotlari tahrirlandi",
      );
      toast("O‘zgarishlar shu qurilmada saqlandi.");
      setEdit(null);
    } catch (err) {
      toast(storageMessage(err), "error");
    }
  }

  if (edit) {
    const set = <K extends keyof EditState>(k: K, v: EditState[K]) => setEdit({ ...edit, [k]: v });
    return (
      <Card data-testid="case-edit-form">
        <h3 className="text-lg font-bold">Ishni tahrirlash</h3>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Input label="Sarlavha" value={edit.title} onChange={(e) => set("title", e.target.value)} error={errors.title} maxLength={160} required data-testid="edit-title" />
          </div>
          <Select label="Rolingiz" value={edit.ownerRole} onChange={(e) => set("ownerRole", e.target.value as OwnerRole)}>
            {(Object.keys(ROLE_LABEL) as OwnerRole[]).map((r) => (
              <option key={r} value={r}>
                {ROLE_LABEL[r]}
              </option>
            ))}
          </Select>
          <Select label="Holat turi" value={edit.scenarioId} onChange={(e) => set("scenarioId", e.target.value)}>
            <option value="">Tanlanmagan</option>
            {scenarios.map((s) => (
              <option key={s.id} value={s.id}>
                {s.titleUz}
                {s.status === "archived" ? " (arxiv)" : ""}
              </option>
            ))}
          </Select>
          <div className="sm:col-span-2">
            <Textarea label="Voqea bayoni" rows={5} value={edit.description} onChange={(e) => set("description", e.target.value)} maxLength={5000} data-testid="edit-description" />
          </div>
          <Input label="Summa (UZS)" inputMode="decimal" value={edit.amount} onChange={(e) => set("amount", e.target.value)} error={errors.amount} data-testid="edit-amount" />
          <Input label="Xarid yoki voqea sanasi" type="date" value={edit.purchaseDate} onChange={(e) => set("purchaseDate", e.target.value)} error={errors.purchaseDate} />
          <Input label={`${other} nomi`} value={edit.sellerName} onChange={(e) => set("sellerName", e.target.value)} maxLength={160} />
          <Input label="Aloqa yo‘li" value={edit.sellerContact} onChange={(e) => set("sellerContact", e.target.value)} maxLength={160} />
        </div>
        <div className="mt-5 flex flex-wrap gap-2">
          <Button onClick={save} data-testid="edit-save">
            Saqlash
          </Button>
          <Button variant="outline" onClick={() => setEdit(null)}>
            Bekor qilish
          </Button>
        </div>
      </Card>
    );
  }

  const rows: [string, string][] = [
    ["Rol", ROLE_LABEL[record.ownerRole]],
    ["Holat turi", scenario ? `${scenario.titleUz}${scenario.status === "archived" ? " (arxivlangan)" : ""}` : "Tanlanmagan"],
    ["Summa", record.amount !== undefined ? `${formatAmount(record.amount)} UZS` : "—"],
    ["Xarid yoki voqea sanasi", fmtDate(record.purchaseDate)],
    [`${other} nomi`, record.sellerName ?? "—"],
    ["Aloqa yo‘li", record.sellerContact ?? "—"],
  ];

  return (
    <div className="space-y-4">
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-lg font-bold">Voqea bayoni</h3>
          <Button variant="outline" size="sm" onClick={() => setEdit(toEdit(record))} data-testid="case-edit">
            <Pencil className="size-4" aria-hidden /> Tahrirlash
          </Button>
        </div>
        <p className="mt-2 text-[15px] break-words whitespace-pre-wrap" data-testid="case-description">
          {record.description || "Bayon kiritilmagan."}
        </p>
        <dl className="mt-4 divide-y divide-line rounded-xl border border-line text-sm">
          {rows.map(([k, v]) => (
            <div key={k} className="grid gap-0.5 px-3.5 py-2 sm:grid-cols-[220px_1fr] sm:gap-3">
              <dt className="text-muted">{k}</dt>
              <dd className="font-medium break-words">{v}</dd>
            </div>
          ))}
        </dl>
      </Card>

      {record.facts.length > 0 && (
        <Card>
          <h3 className="font-bold">Holatga xos javoblar</h3>
          <dl className="mt-3 divide-y divide-line rounded-xl border border-line text-sm">
            {record.facts.map((f) => (
              <div key={f.key} className="grid gap-0.5 px-3.5 py-2 sm:grid-cols-[220px_1fr] sm:gap-3">
                <dt className="text-muted">{f.label}</dt>
                <dd className="font-medium break-words whitespace-pre-wrap">{f.value}</dd>
              </div>
            ))}
          </dl>
        </Card>
      )}

      <Card>
        <h3 className="font-bold">Faktlarning maqomi</h3>
        <ul className="mt-3 space-y-2 text-sm">
          <li className="flex items-start gap-2">
            <span className="mt-0.5 rounded bg-tint px-1.5 text-[11px] font-bold text-primary-dark">SIZ AYTGAN</span>
            Yuqoridagi barcha ma’lumotlar — siz kiritgan faktlar ({rows.filter(([, v]) => v !== "—").length + record.facts.length} ta maydon).
          </li>
          <li className="flex items-start gap-2">
            <span className="mt-0.5 rounded bg-warning-bg px-1.5 text-[11px] font-bold text-warning">QOIDAVIY</span>
            Tekshiruv qaydlari: {record.observations.length} ta. Ular matndagi belgilarga asoslangan.
          </li>
          <li className="flex items-start gap-2">
            <span className="mt-0.5 rounded bg-bg px-1.5 text-[11px] font-bold text-muted">TASDIQLANMAGAN</span>
            Tashqi manba (bank, platforma, davlat organi) tomonidan tasdiqlangan fakt yo‘q. DalilBox hech narsani tasdiqlamaydi.
          </li>
        </ul>
      </Card>
    </div>
  );
}

function ActionsMenu({ onExport, onDelete }: { onExport: () => void; onDelete: () => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        ref.current?.querySelector<HTMLButtonElement>("[data-testid=case-actions]")?.focus();
      }
    };
    document.addEventListener("mousedown", away);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", away);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);
  const item = "flex min-h-11 w-full items-center gap-2 rounded-lg px-3 text-left text-sm font-semibold hover:bg-tint";
  return (
    <div className="relative" ref={ref}>
      <Button variant="outline" onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-haspopup="menu" data-testid="case-actions">
        <MoreHorizontal className="size-4" aria-hidden /> Amallar <ChevronDown className="size-4" aria-hidden />
      </Button>
      {open && (
        <div role="menu" className="absolute right-0 z-30 mt-1.5 w-56 animate-fade-in rounded-xl border border-line bg-surface p-1.5 shadow-card">
          <button
            type="button"
            role="menuitem"
            className={item}
            data-testid="case-export-one"
            onClick={() => {
              setOpen(false);
              onExport();
            }}
          >
            <Download className="size-4 text-muted" aria-hidden /> Eksport (zaxira fayl)
          </button>
          <button
            type="button"
            role="menuitem"
            className={`${item} text-danger hover:bg-danger-bg`}
            data-testid="case-delete-open"
            onClick={() => {
              setOpen(false);
              onDelete();
            }}
          >
            <Trash2 className="size-4" aria-hidden /> Ishni o‘chirish
          </button>
        </div>
      )}
    </div>
  );
}

export function CaseDetail({ initialTab = "umumiy", startEditing = false }: { initialTab?: string; startEditing?: boolean }) {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const toast = useToast();
  const record = useCase(id);
  const attachments = useAttachments(id);
  const [tab, setTab] = useState(initialTab);
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (record === undefined) {
    return (
      <Container className="min-h-[110vh] py-8">
        <Skeleton className="h-10 w-2/3" />
        <Skeleton className="mt-4 h-[560px]" />
      </Container>
    );
  }
  if (record === null) {
    return (
      <Container className="py-12">
        <div data-testid="case-missing">
        <EmptyState icon={<FolderOpen className="size-6" aria-hidden />} title="Ish topilmadi" text="Ehtimol, bu boshqa qurilmada saqlangan yoki o‘chirilgan. Ishlar faqat yaratilgan brauzerda ko‘rinadi." action={<ButtonLink href="/dalillar">Dalillarimga qaytish</ButtonLink>} />
        </div>
      </Container>
    );
  }

  const done = record.checklist.filter((c) => c.done).length;
  const tabs = [
    { id: "umumiy", label: "Umumiy", icon: <ClipboardCheck className="size-4" aria-hidden /> },
    { id: "voqealar", label: "Voqealar", icon: <CalendarClock className="size-4" aria-hidden />, count: record.events.length },
    { id: "dalillar", label: "Dalillar", icon: <Paperclip className="size-4" aria-hidden />, count: attachments.length },
    { id: "qaydlar", label: "Tekshiruv qaydlari", icon: <ScanLine className="size-4" aria-hidden />, count: record.observations.length },
    { id: "checklist", label: "Checklist", icon: <ListChecks className="size-4" aria-hidden />, count: record.checklist.length },
  ];
  const active = tabs.some((t) => t.id === tab) ? tab : "umumiy";

  return (
    <Container className="py-6 sm:py-8">
      <Breadcrumbs items={[{ label: "Dalillarim", href: "/dalillar" }, { label: record.title }]} />
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <div className="mb-1 flex flex-wrap items-center gap-1.5">
            <StatusBadge status={record.status} />
            {record.isDemo && <DemoBadge />}
          </div>
          <h1 className="text-[22px] leading-tight font-bold tracking-tight break-words sm:text-[28px]" data-testid="case-title">
            {record.title}
          </h1>
          <p className="mt-1 text-[13px] text-muted">Oxirgi o‘zgarish: {fmtDateTime(record.updatedAt)} · faqat shu qurilmada</p>
        </div>
        <div className="flex flex-wrap items-end gap-2">
          <div className="w-44">
            <Select
              label="Status"
              value={record.status}
              data-testid="case-status"
              onChange={async (e) => {
                try {
                  await setCaseStatus(record, e.target.value as CaseStatus);
                  toast("Status yangilandi.");
                } catch (err) {
                  toast(storageMessage(err), "error");
                }
              }}
            >
              {STATUS_ORDER.map((s) => (
                <option key={s} value={s}>
                  {STATUS_LABEL[s]}
                </option>
              ))}
            </Select>
          </div>
          <ButtonLink href={`/murojaat?case=${record.id}`} data-testid="case-pdf">
            <FileDown className="size-4" aria-hidden /> Murojaat / PDF
          </ButtonLink>
          <ActionsMenu
            onExport={async () => {
              try {
                await downloadBackup([record.id], "cases");
                toast("Ish zaxira fayli yuklab olindi.");
              } catch (err) {
                toast(storageMessage(err), "error");
              }
            }}
            onDelete={() => setConfirmDelete(true)}
          />
        </div>
      </div>

      <dl className="mt-4 grid grid-cols-4 gap-2" data-testid="case-summary">
        {[
          ["Voqealar", String(record.events.length), "summary-events"],
          ["Dalillar", String(attachments.length), "summary-files"],
          ["Qaydlar", String(record.observations.length), "summary-notes"],
          ["Checklist", `${done}/${record.checklist.length}`, "summary-checklist"],
        ].map(([k, v, t]) => (
          <div key={k} className="min-w-0 rounded-xl border border-line bg-surface px-2.5 py-2">
            <dt className="truncate text-[11.5px] text-muted sm:text-xs">{k}</dt>
            <dd className="text-lg leading-tight font-extrabold" data-testid={t}>
              {v}
            </dd>
          </div>
        ))}
      </dl>

      <div className="mt-4">
        <Tabs tabs={tabs} active={active} onChange={setTab} label="Ish bo‘limlari" />
      </div>

      <div className="mt-5 grid gap-6 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-8" role="tabpanel" id={`panel-${active}`} aria-labelledby={`tab-${active}`}>
          {active === "umumiy" && <Overview key={record.id} record={record} startEditing={startEditing} />}
          {active === "voqealar" && <EventsPanel record={record} attachments={attachments} />}
          {active === "dalillar" && <EvidencePanel record={record} attachments={attachments} />}
          {active === "qaydlar" && <NotesPanel record={record} />}
          {active === "checklist" && <ChecklistPanel record={record} attachmentCount={attachments.length} />}
        </div>
        <aside className="lg:col-span-4">
          <div className="space-y-4 lg:sticky lg:top-20">
            <Card>
              <h2 className="font-bold">Status tarixi</h2>
              <ol className="mt-3 max-h-48 space-y-1.5 overflow-auto text-sm" data-testid="status-log">
                {record.statusLog.map((s, i) => (
                  <li key={`${s.at}-${i}`} className="flex justify-between gap-3">
                    <span className="font-medium">{STATUS_LABEL[s.to]}</span>
                    <span className="text-muted">{fmtDateTime(s.at)}</span>
                  </li>
                ))}
              </ol>
            </Card>
            <Callout tone="neutral" title="Faqat shu qurilmada">
              Bu ish boshqa telefon yoki kompyuterda ko‘rinmaydi. Ko‘chirish uchun «Eksport» qiling va u yerda «Import» qiling.
            </Callout>
          </div>
        </aside>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        danger
        title="Ishni o‘chirasizmi?"
        confirmLabel="O‘chirish"
        text={
          <>
            <strong>«{record.title}»</strong> ishi, {attachments.length} ta dalil fayli va murojaat qoralamalari butunlay o‘chiriladi. Qayta tiklab bo‘lmaydi.
          </>
        }
        onConfirm={async () => {
          try {
            await deleteCase(record.id);
            toast("Ish o‘chirildi.");
            router.push("/dalillar");
          } catch (err) {
            toast(storageMessage(err), "error");
            setConfirmDelete(false);
          }
        }}
      />
    </Container>
  );
}
