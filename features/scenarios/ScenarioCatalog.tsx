"use client";

import { useMemo, useState } from "react";
import { Search, SlidersHorizontal, X } from "lucide-react";
import type { Actor, ScenarioCategory } from "@/types/domain";
import { Button, Container, EmptyState, Skeleton, cx } from "@/components/ui/basic";
import { Input, Select } from "@/components/ui/form";
import { ScenarioCard } from "@/components/scenarios/ScenarioCard";
import { useScenarioRows } from "@/lib/db/hooks";
import { ACTOR_LABEL, CATEGORY_LABEL } from "@/lib/format";
import { normalizeText } from "@/lib/rules/engine";

type Sort = "default" | "alpha" | "updated";
const SORT_LABEL: Record<Sort, string> = { default: "Odatiy tartib", alpha: "Alifbo bo‘yicha", updated: "Yangilangan" };

export function ScenarioCatalog() {
  const rows = useScenarioRows();
  const loading = rows === undefined;
  const scenarios = useMemo(() => (rows ?? []).filter((s) => s.status === "active"), [rows]);
  const [query, setQuery] = useState("");
  const [actor, setActor] = useState<"" | Actor>("");
  const [category, setCategory] = useState<"" | ScenarioCategory>("");
  const [sort, setSort] = useState<Sort>("default");
  const [panel, setPanel] = useState(false);

  const usedCategories = useMemo(() => (Object.keys(CATEGORY_LABEL) as ScenarioCategory[]).filter((c) => scenarios.some((s) => s.category === c)), [scenarios]);

  const list = useMemo(() => {
    const q = normalizeText(query.trim());
    const found = scenarios.filter((s) => {
      if (actor && s.actor !== actor && s.actor !== "all") return false;
      if (category && s.category !== category) return false;
      if (q && !normalizeText(`${s.titleUz} ${s.descriptionUz}`).includes(q)) return false;
      return true;
    });
    if (sort === "alpha") return [...found].sort((a, b) => a.titleUz.localeCompare(b.titleUz, "uz"));
    if (sort === "updated") return [...found].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    return found;
  }, [scenarios, query, actor, category, sort]);

  const filtered = Boolean(query || actor || category);
  const activeCount = (actor ? 1 : 0) + (sort !== "default" ? 1 : 0);
  const clear = () => {
    setQuery("");
    setActor("");
    setCategory("");
    setSort("default");
  };

  const chip = (active: boolean) =>
    cx("inline-flex min-h-9 shrink-0 items-center rounded-full border px-3.5 text-[13px] font-semibold transition-colors", active ? "border-primary bg-primary text-white" : "border-line bg-surface text-ink hover:border-primary-soft");

  return (
    <Container className="py-6 sm:py-8">
      <p className="text-xs font-bold tracking-wider text-primary uppercase">Holatlar katalogi</p>
      <h1 className="mt-1 text-[26px] leading-tight font-bold tracking-tight sm:text-[32px]">Qaysi holatga duch keldingiz?</h1>
      <p className="mt-1 max-w-2xl text-[15px] text-muted">
        {loading ? "Holatlar yuklanmoqda…" : `${scenarios.length} ta keng tarqalgan holat.`} Har birida nimani tekshirish, qaysi dalillarni yig‘ish va keyingi qadam ko‘rsatilgan.
      </p>

      <div className="mt-4 rounded-2xl border border-line bg-surface p-3" role="search" aria-label="Holatlarni saralash">
        <div className="flex gap-2">
          <div className="relative min-w-0 flex-1">
            <Input label="Qidirish" hideLabel placeholder="Masalan: chek, kuryer, QR" value={query} onChange={(e) => setQuery(e.target.value)} className="pl-10" data-testid="scenario-search" />
            <Search className="pointer-events-none absolute top-3 left-3 size-5 text-muted" aria-hidden />
          </div>
          <Button variant="outline" className="md:hidden" onClick={() => setPanel((v) => !v)} aria-expanded={panel} aria-controls="scenario-filters" data-testid="scenario-filter-toggle">
            <SlidersHorizontal className="size-4" aria-hidden /> Filtrlar{activeCount > 0 ? ` (${activeCount})` : ""}
          </Button>
          <div id="scenario-filters" className={cx("gap-2 md:flex", panel ? "fixed inset-x-0 bottom-0 z-40 flex flex-col rounded-t-3xl border-t border-line bg-surface p-4 shadow-card md:static md:flex-row md:rounded-none md:border-0 md:p-0 md:shadow-none" : "hidden")} data-testid="scenario-filter-panel">
            {panel && (
              <div className="flex items-center justify-between md:hidden">
                <p className="font-bold">Filtrlar</p>
                <button type="button" onClick={() => setPanel(false)} className="grid size-11 place-items-center rounded-xl hover:bg-tint" aria-label="Filtrlarni yopish">
                  <X className="size-5" aria-hidden />
                </button>
              </div>
            )}
            <Select label="Kim uchun" hideLabel={!panel} value={actor} onChange={(e) => setActor(e.target.value as Actor | "")} data-testid="scenario-actor" className="md:w-40">
              <option value="">Hamma uchun</option>
              <option value="buyer">Xaridor</option>
              <option value="seller">Sotuvchi</option>
            </Select>
            <Select label="Toifa" hideLabel={!panel} value={category} onChange={(e) => setCategory(e.target.value as ScenarioCategory | "")} data-testid="scenario-category" className="md:w-44">
              <option value="">Barcha toifalar</option>
              {(Object.keys(CATEGORY_LABEL) as ScenarioCategory[]).map((c) => (
                <option key={c} value={c}>
                  {CATEGORY_LABEL[c]}
                </option>
              ))}
            </Select>
            <Select label="Tartib" hideLabel={!panel} value={sort} onChange={(e) => setSort(e.target.value as Sort)} data-testid="scenario-sort" className="md:w-44">
              {(Object.keys(SORT_LABEL) as Sort[]).map((k) => (
                <option key={k} value={k}>
                  {SORT_LABEL[k]}
                </option>
              ))}
            </Select>
            {panel && (
              <Button className="md:hidden" onClick={() => setPanel(false)} data-testid="scenario-filter-apply">
                {list.length} ta holatni ko‘rsatish
              </Button>
            )}
          </div>
        </div>

        <div className="no-scrollbar -mx-3 mt-3 flex gap-1.5 overflow-x-auto px-3" role="group" aria-label="Toifa bo‘yicha tez tanlash">
          <button type="button" className={chip(!category)} aria-pressed={!category} onClick={() => setCategory("")} data-testid="category-chip-all">
            Hammasi
          </button>
          {usedCategories.map((c) => (
            <button key={c} type="button" className={chip(category === c)} aria-pressed={category === c} onClick={() => setCategory(category === c ? "" : c)} data-testid={`category-chip-${c}`}>
              {CATEGORY_LABEL[c]}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-3 flex min-h-9 flex-wrap items-center gap-2">
        <p className="text-sm text-muted" aria-live="polite" data-testid="scenario-count">
          {loading ? "Yuklanmoqda…" : `${list.length} ta holat ko‘rsatilmoqda`}
        </p>
        {actor && (
          <button type="button" onClick={() => setActor("")} className="inline-flex min-h-8 items-center gap-1 rounded-full bg-tint px-2.5 text-xs font-semibold text-primary-dark" data-testid="filter-chip">
            {ACTOR_LABEL[actor]} <X className="size-3.5" aria-hidden />
            <span className="sr-only">filtrini olib tashlash</span>
          </button>
        )}
        {filtered && (
          <Button variant="ghost" size="sm" onClick={clear} data-testid="scenario-clear">
            Tozalash
          </Button>
        )}
      </div>

      {loading ? (
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-40" />
          ))}
        </div>
      ) : list.length === 0 ? (
        <div className="mt-3">
          <EmptyState icon={<Search className="size-6" aria-hidden />} title="Hech narsa topilmadi" text="Qidiruv so‘zini o‘zgartiring yoki filtrlarni tozalang." action={<Button onClick={clear}>Filtrlarni tozalash</Button>} />
        </div>
      ) : (
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((s) => (
            <ScenarioCard key={s.id} scenario={s} />
          ))}
        </div>
      )}
    </Container>
  );
}
