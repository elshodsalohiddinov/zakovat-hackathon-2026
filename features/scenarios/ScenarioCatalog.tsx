"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import type { Actor, ScenarioCategory } from "@/types/domain";
import { Button, Container, EmptyState, PageHeader, Skeleton } from "@/components/ui/basic";
import { Input, Select } from "@/components/ui/form";
import { ScenarioCard } from "@/components/scenarios/ScenarioCard";
import { useScenarioRows } from "@/lib/db/hooks";
import { CATEGORY_LABEL } from "@/lib/format";
import { normalizeText } from "@/lib/rules/engine";

export function ScenarioCatalog() {
  const rows = useScenarioRows();
  const loading = rows === undefined;
  const scenarios = useMemo(() => (rows ?? []).filter((s) => s.status === "active"), [rows]);
  const [query, setQuery] = useState("");
  const [actor, setActor] = useState<"" | Actor>("");
  const [category, setCategory] = useState<"" | ScenarioCategory>("");
  const [sort, setSort] = useState<"default" | "alpha">("default");

  const list = useMemo(() => {
    const q = normalizeText(query.trim());
    const rows = scenarios.filter((s) => {
      if (actor && s.actor !== actor && s.actor !== "all") return false;
      if (category && s.category !== category) return false;
      if (q && !normalizeText(`${s.titleUz} ${s.descriptionUz}`).includes(q)) return false;
      return true;
    });
    return sort === "alpha" ? [...rows].sort((a, b) => a.titleUz.localeCompare(b.titleUz, "uz")) : rows;
  }, [scenarios, query, actor, category, sort]);

  const filtered = Boolean(query || actor || category);
  const clear = () => {
    setQuery("");
    setActor("");
    setCategory("");
  };

  return (
    <Container className="py-8 sm:py-10">
      <PageHeader eyebrow="Holatlar katalogi" title={loading ? "Holatlar katalogi" : `${scenarios.length} ta muammo — ${scenarios.length} ta yechim yo‘li`} text="O‘zingizga mos holatni tanlang. Har birida nimani tekshirish, qaysi dalillarni yig‘ish va keyin nima qilish ko‘rsatilgan." />
      <div className="mt-6 grid gap-3 rounded-2xl border border-line bg-surface p-4 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_1fr_auto]" role="search" aria-label="Holatlarni saralash">
        <div className="relative">
          <Input label="Qidirish" hideLabel placeholder="Sarlavha yoki tavsif bo‘yicha qidirish" value={query} onChange={(e) => setQuery(e.target.value)} className="pl-10" data-testid="scenario-search" />
          <Search className="pointer-events-none absolute top-3 left-3 size-5 text-muted" aria-hidden />
        </div>
        <Select label="Kim uchun" hideLabel value={actor} onChange={(e) => setActor(e.target.value as Actor | "")} data-testid="scenario-actor">
          <option value="">Hamma uchun</option>
          <option value="buyer">Xaridor</option>
          <option value="seller">Sotuvchi</option>
        </Select>
        <Select label="Toifa" hideLabel value={category} onChange={(e) => setCategory(e.target.value as ScenarioCategory | "")} data-testid="scenario-category">
          <option value="">Barcha toifalar</option>
          {(Object.keys(CATEGORY_LABEL) as ScenarioCategory[]).map((c) => (
            <option key={c} value={c}>
              {CATEGORY_LABEL[c]}
            </option>
          ))}
        </Select>
        <Select label="Tartib" hideLabel value={sort} onChange={(e) => setSort(e.target.value as "default" | "alpha")}>
          <option value="default">Odatiy tartib</option>
          <option value="alpha">Alifbo bo‘yicha</option>
        </Select>
        <Button variant="outline" onClick={clear} disabled={!filtered} data-testid="scenario-clear">
          Tozalash
        </Button>
      </div>
      <p className="mt-3 text-sm text-muted" aria-live="polite" data-testid="scenario-count">
        {loading ? "Yuklanmoqda…" : `${list.length} ta holat ko‘rsatilmoqda`}
      </p>
      {loading ? (
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-56" />
          ))}
        </div>
      ) : list.length === 0 ? (
        <div className="mt-4">
          <EmptyState icon={<Search className="size-6" aria-hidden />} title="Hech narsa topilmadi" text="Qidiruv so‘zini o‘zgartiring yoki filtrlarni tozalang." action={<Button onClick={clear}>Filtrlarni tozalash</Button>} />
        </div>
      ) : (
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((s) => (
            <ScenarioCard key={s.id} scenario={s} />
          ))}
        </div>
      )}
    </Container>
  );
}
