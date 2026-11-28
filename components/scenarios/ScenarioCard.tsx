import Link from "next/link";
import { ArrowRight, FolderPlus } from "lucide-react";
import type { Scenario } from "@/types/domain";
import { Badge } from "@/components/ui/basic";
import { ScenarioTile } from "@/components/layout/brand";
import { ACTOR_LABEL, CATEGORY_LABEL } from "@/lib/format";

export function ScenarioCard({ scenario, compact }: { scenario: Scenario; compact?: boolean }) {
  const href = `/holatlar/${scenario.slug}`;
  if (compact) {
    return (
      <Link
        href={href}
        data-testid="scenario-card"
        data-slug={scenario.slug}
        className="group flex items-start gap-3 rounded-2xl border border-line bg-surface p-3 shadow-card transition duration-150 hover:-translate-y-0.5 hover:border-primary-soft hover:shadow-lift"
      >
        <ScenarioTile name={scenario.icon} />
        <span className="min-w-0">
          <span className="block font-semibold group-hover:text-primary-dark">{scenario.titleUz}</span>
          <span className="mt-0.5 line-clamp-2 block text-sm text-muted">{scenario.descriptionUz}</span>
        </span>
      </Link>
    );
  }
  return (
    <article data-testid="scenario-card" data-slug={scenario.slug} className="group relative flex flex-col rounded-2xl border border-line bg-surface p-4 shadow-card transition duration-150 hover:-translate-y-0.5 hover:border-primary-soft hover:shadow-lift">
      <div className="flex items-start gap-3">
        <ScenarioTile name={scenario.icon} />
        <div className="min-w-0 flex-1">
          <h3 className="text-[16px] leading-snug font-bold">
            {/* Butun karta bosiladi (after:inset-0), lekin ichki havolalar ustida qoladi. */}
            <Link href={href} className="after:absolute after:inset-0 after:rounded-2xl group-hover:text-primary-dark" data-testid="scenario-more">
              {scenario.titleUz}
            </Link>
          </h3>
          <div className="mt-1 flex flex-wrap gap-1">
            <Badge tone="primary">{ACTOR_LABEL[scenario.actor]}</Badge>
            <Badge>{CATEGORY_LABEL[scenario.category]}</Badge>
          </div>
        </div>
      </div>
      <p className="mt-2.5 line-clamp-2 text-[13.5px] text-muted">{scenario.descriptionUz}</p>
      <div className="mt-auto flex items-center justify-between gap-2 pt-3">
        <span className="inline-flex items-center gap-1 text-sm font-semibold text-primary">
          Ko‘rish <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
        </span>
        <Link href={`/dalillar/yangi?holat=${scenario.slug}`} className="relative z-10 inline-flex min-h-9 items-center gap-1 rounded-lg px-2 text-[13px] font-semibold text-muted hover:bg-tint hover:text-primary" data-testid="scenario-new-case">
          <FolderPlus className="size-4" aria-hidden /> Ish ochish
        </Link>
      </div>
    </article>
  );
}
