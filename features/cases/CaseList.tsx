"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Download, EllipsisVertical, FileUp, FolderOpen, Paperclip, Plus, Search, Trash2 } from "lucide-react";
import type { CaseRecord, CaseStatus, ScenarioCategory } from "@/types/domain";
import { Button, ButtonLink, Callout, Card, Container, DemoBadge, EmptyState, PageHeader, Skeleton } from "@/components/ui/basic";
import { Input, Select } from "@/components/ui/form";
import { ConfirmDialog, Dialog, useToast } from "@/components/ui/overlay";
import { ImportDialog, StatusBadge, downloadBackup } from "@/components/cases/shared";
import { useAttachmentCounts, useCases, useScenarios } from "@/lib/db/hooks";
import { deleteCase, wipeUserData } from "@/lib/db/repo";
import { STORAGE_ERROR, storageMessage } from "@/lib/db/db";
import { CATEGORY_LABEL, ROLE_LABEL, STATUS_LABEL, STATUS_ORDER, fmtDateTime } from "@/lib/format";
import { normalizeText } from "@/lib/rules/engine";

/** Menyu bandi bosilgach, uni o'rab turgan <details> menyusini yopadi. */
function closeMenu(e: React.MouseEvent<HTMLElement>) {
  e.currentTarget.closest("details")?.removeAttribute("open");
}

export function CaseList() {
  const cases = useCases();
  const scenarios = useScenarios(true);
  const counts = useAttachmentCounts();
  const toast = useToast();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<"" | ScenarioCategory>("");
  const [status, setStatus] = useState<"" | CaseStatus>("");
  const [sort, setSort] = useState<"updated" | "created">("updated");
  const [toDelete, setToDelete] = useState<CaseRecord | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [wipeStep, setWipeStep] = useState<0 | 1 | 2>(0);
  const [busy, setBusy] = useState(false);

  const list = useMemo(() => (Array.isArray(cases) ? cases : []), [cases]);
  const scenarioOf = (c: CaseRecord) => scenarios.find((s) => s.id === c.scenarioId);

  const filtered = useMemo(() => {
    const q = normalizeText(query.trim());
    const rows = list.filter((c) => {
      if (status && c.status !== status) return false;
      if (category && scenarios.find((s) => s.id === c.scenarioId)?.category !== category) return false;
      if (q && !normalizeText(`${c.title} ${c.sellerName ?? ""}`).includes(q)) return false;
      return true;
    });
    return sort === "created" ? [...rows].sort((a, b) => b.createdAt.localeCompare(a.createdAt)) : rows;
  }, [list, scenarios, query, category, status, sort]);

  const isFiltered = Boolean(query || category || status);
  const clear = () => {
    setQuery("");
    setCategory("");
    setStatus("");
  };

  async function exportAll(ids?: string[]) {
    setBusy(true);
    try {
      await downloadBackup(ids, "cases");
      toast("Zaxira fayl yuklab olindi. Unda shaxsiy ma’lumotlaringiz bor — ehtiyot qilib saqlang.");
    } catch (e) {
      toast(storageMessage(e), "error");
    } finally {
      setBusy(false);
    }
  }

  const stats = [
    { label: "Jami ishlar", value: list.length },
    { label: "Jarayonda", value: list.filter((c) => c.status === "draft" || c.status === "collecting").length },
    { label: "Murojaatga tayyor", value: list.filter((c) => c.status === "ready").length },
    { label: "Yopilgan", value: list.filter((c) => c.status === "closed").length },
  ];

  return (
    <Container className="py-8 sm:py-10">
      <PageHeader
        eyebrow="Faqat shu qurilmada"
        title="Dalillarim"
        text="Ishlaringiz va dalil fayllaringiz shu brauzerda saqlanadi. Brauzer ma’lumotlari tozalansa, ular o‘chadi — zaxira nusxa oling."
        actions={
          <>
            <ButtonLink href="/dalillar/yangi" data-testid="new-case">
              <Plus className="size-4" aria-hidden /> Yangi ish
            </ButtonLink>
            <Button variant="secondary" onClick={() => exportAll()} disabled={list.length === 0} loading={busy} data-testid="export-all">
              <Download className="size-4" aria-hidden /> Eksport
            </Button>
            <Button variant="outline" onClick={() => setImportOpen(true)} data-testid="import-open">
              <FileUp className="size-4" aria-hidden /> Import
            </Button>
            <details className="relative">
              <summary className="grid size-11 cursor-pointer list-none place-items-center rounded-xl border border-line bg-surface hover:bg-bg" aria-label="Qo‘shimcha amallar" data-testid="more-actions">
                <EllipsisVertical className="size-5" aria-hidden />
              </summary>
              <div className="absolute right-0 z-20 mt-1 w-60 rounded-xl border border-line bg-surface p-1.5 shadow-lift">
                <button type="button" disabled={list.length === 0} onClick={(e) => { closeMenu(e); setWipeStep(1); }} data-testid="wipe-open" className="flex min-h-11 w-full items-center gap-2 rounded-lg px-3 text-left text-sm font-semibold text-danger hover:bg-danger-bg disabled:opacity-50">
                  <Trash2 className="size-4" aria-hidden /> Barchasini o‘chirish
                </button>
              </div>
            </details>
          </>
        }
      />

      {cases === "error" && (
        <Callout tone="danger" role="alert" className="mt-6">
          {STORAGE_ERROR}
        </Callout>
      )}

      <dl className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4" data-testid="case-stats">
        {stats.map((s) => (
          <Card key={s.label}>
            <dt className="text-sm text-muted">{s.label}</dt>
            <dd className="mt-1 text-3xl font-extrabold tracking-tight">{cases === undefined ? "…" : s.value}</dd>
          </Card>
        ))}
      </dl>

      {cases === undefined ? (
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <Skeleton className="h-40" />
          <Skeleton className="h-40" />
        </div>
      ) : list.length === 0 ? (
        <div className="mt-6" data-testid="cases-empty">
          <EmptyState
            icon={<FolderOpen className="size-6" aria-hidden />}
            title="Hali ish yo‘q"
            text="Muammoingizni qayd etishdan boshlang: voqeani yozing, dalillarni qo‘shing va murojaat qoralamasini tayyorlang."
            action={<ButtonLink href="/dalillar/yangi">Yangi ish yaratish</ButtonLink>}
          />
        </div>
      ) : (
        <>
          <div className="mt-6 grid gap-3 rounded-2xl border border-line bg-surface p-4 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_1fr_auto]" role="search" aria-label="Ishlarni saralash">
            <div className="relative">
              <Input label="Qidirish" hideLabel placeholder="Sarlavha yoki sotuvchi bo‘yicha" value={query} onChange={(e) => setQuery(e.target.value)} className="pl-10" data-testid="case-search" />
              <Search className="pointer-events-none absolute top-3 left-3 size-5 text-muted" aria-hidden />
            </div>
            <Select label="Toifa" hideLabel value={category} onChange={(e) => setCategory(e.target.value as ScenarioCategory | "")}>
              <option value="">Barcha toifalar</option>
              {(Object.keys(CATEGORY_LABEL) as ScenarioCategory[]).map((c) => (
                <option key={c} value={c}>
                  {CATEGORY_LABEL[c]}
                </option>
              ))}
            </Select>
            <Select label="Status" hideLabel value={status} onChange={(e) => setStatus(e.target.value as CaseStatus | "")} data-testid="case-status-filter">
              <option value="">Barcha statuslar</option>
              {STATUS_ORDER.map((s) => (
                <option key={s} value={s}>
                  {STATUS_LABEL[s]}
                </option>
              ))}
            </Select>
            <Select label="Tartib" hideLabel value={sort} onChange={(e) => setSort(e.target.value as "updated" | "created")}>
              <option value="updated">Oxirgi o‘zgarish bo‘yicha</option>
              <option value="created">Yaratilgan vaqti bo‘yicha</option>
            </Select>
            <Button variant="outline" onClick={clear} disabled={!isFiltered}>
              Tozalash
            </Button>
          </div>

          {filtered.length === 0 ? (
            <div className="mt-4">
              <EmptyState icon={<Search className="size-6" aria-hidden />} title="Mos ish topilmadi" text="Filtrlarni o‘zgartiring yoki tozalang." action={<Button onClick={clear}>Filtrlarni tozalash</Button>} />
            </div>
          ) : (
            <ul className="mt-4 grid gap-4 md:grid-cols-2" data-testid="case-list">
              {filtered.map((c) => {
                const sc = scenarioOf(c);
                return (
                  <li key={c.id}>
                    <Card className="flex h-full flex-col" data-testid="case-card">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
                            <StatusBadge status={c.status} />
                            {c.isDemo && <DemoBadge />}
                          </div>
                          <h2 className="text-lg leading-snug font-bold break-words">
                            <Link href={`/dalillar/${c.id}`} className="hover:text-primary-dark">
                              {c.title}
                            </Link>
                          </h2>
                        </div>
                        <details className="relative shrink-0">
                          <summary className="grid size-10 cursor-pointer list-none place-items-center rounded-lg hover:bg-bg" aria-label={`«${c.title}» uchun amallar`} data-testid="case-menu">
                            <EllipsisVertical className="size-5 text-muted" aria-hidden />
                          </summary>
                          <div className="absolute right-0 z-20 mt-1 w-48 rounded-xl border border-line bg-surface p-1.5 shadow-lift">
                            <Link href={`/dalillar/${c.id}?tahrir=1`} onClick={closeMenu} className="flex min-h-10 items-center rounded-lg px-3 text-sm font-semibold hover:bg-bg">
                              Tahrirlash
                            </Link>
                            <button type="button" onClick={(e) => { closeMenu(e); void exportAll([c.id]); }} className="flex min-h-10 w-full items-center rounded-lg px-3 text-left text-sm font-semibold hover:bg-bg" data-testid="case-export">
                              Eksport
                            </button>
                            <button type="button" onClick={(e) => { closeMenu(e); setToDelete(c); }} className="flex min-h-10 w-full items-center rounded-lg px-3 text-left text-sm font-semibold text-danger hover:bg-danger-bg" data-testid="case-delete">
                              O‘chirish
                            </button>
                          </div>
                        </details>
                      </div>
                      <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5 text-sm">
                        <div className="min-w-0">
                          <dt className="text-xs text-muted">Holat</dt>
                          <dd className="truncate font-medium">{sc?.titleUz ?? "Tanlanmagan"}</dd>
                        </div>
                        <div className="min-w-0">
                          <dt className="text-xs text-muted">{c.ownerRole === "seller" ? "Xaridor" : "Sotuvchi"}</dt>
                          <dd className="truncate font-medium">{c.sellerName ?? "—"}</dd>
                        </div>
                        <div>
                          <dt className="text-xs text-muted">Rol</dt>
                          <dd className="font-medium">{ROLE_LABEL[c.ownerRole]}</dd>
                        </div>
                        <div>
                          <dt className="text-xs text-muted">Yangilangan</dt>
                          <dd className="font-medium">{fmtDateTime(c.updatedAt)}</dd>
                        </div>
                      </dl>
                      <div className="mt-auto flex items-center justify-between gap-3 pt-4">
                        <span className="inline-flex items-center gap-1.5 text-sm text-muted">
                          <Paperclip className="size-4" aria-hidden /> {counts[c.id] ?? 0} ta fayl
                        </span>
                        <ButtonLink href={`/dalillar/${c.id}`} size="sm" data-testid="case-open">
                          Ochish
                        </ButtonLink>
                      </div>
                    </Card>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}

      <ConfirmDialog
        open={toDelete !== null}
        onClose={() => setToDelete(null)}
        danger
        title="Ishni o‘chirasizmi?"
        confirmLabel="O‘chirish"
        text={
          <>
            <strong>«{toDelete?.title}»</strong> ishi, uning dalil fayllari va murojaat qoralamalari butunlay o‘chiriladi. Buni qayta tiklab bo‘lmaydi.
          </>
        }
        onConfirm={async () => {
          if (!toDelete) return;
          try {
            await deleteCase(toDelete.id);
            toast("Ish o‘chirildi.");
          } catch (e) {
            toast(storageMessage(e), "error");
          }
          setToDelete(null);
        }}
      />

      <Dialog
        open={wipeStep > 0}
        onClose={() => setWipeStep(0)}
        title={wipeStep === 2 ? "Oxirgi tasdiq" : "Barcha ishlarni o‘chirish"}
        testId="wipe-dialog"
        footer={
          <>
            <Button variant="outline" onClick={() => setWipeStep(0)}>
              Bekor qilish
            </Button>
            {wipeStep === 1 ? (
              <Button variant="danger" onClick={() => setWipeStep(2)} data-testid="wipe-next">
                Davom etish
              </Button>
            ) : (
              <Button
                variant="danger"
                data-testid="wipe-confirm"
                onClick={async () => {
                  try {
                    await wipeUserData();
                    toast("Barcha ishlar va dalil fayllari o‘chirildi.");
                  } catch (e) {
                    toast(storageMessage(e), "error");
                  }
                  setWipeStep(0);
                }}
              >
                Ha, hammasini o‘chirish
              </Button>
            )}
          </>
        }
      >
        {wipeStep === 1 ? (
          <p className="text-[15px]">
            Shu brauzerdagi <strong>{list.length} ta ish</strong>, barcha dalil fayllari va qoralamalar o‘chiriladi. Avval «Eksport» orqali zaxira nusxa olishingizni tavsiya qilamiz.
          </p>
        ) : (
          <p className="text-[15px] font-semibold text-danger">Bu amalni qaytarib bo‘lmaydi. Haqiqatan ham hammasini o‘chirasizmi?</p>
        )}
      </Dialog>

      <ImportDialog open={importOpen} onClose={() => setImportOpen(false)} />
    </Container>
  );
}
