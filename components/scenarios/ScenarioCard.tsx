import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { Scenario } from "@/types/domain";
import { Badge, ButtonLink } from "@/components/ui/basic";
import { ScenarioIcon } from "@/components/layout/brand";
import { ACTOR_LABEL, CATEGORY_LABEL } from "@/lib/format";

export function ScenarioCard({ scenario, compact }: { scenario: Scenario; compact?: boolean }) {
  const href = `/holatlar/${scenario.slug}`;
  if (compact) {
    return (
      <Link
        href={href}
        data-testid="scenario-card"
        data-slug={scenario.slug}
        className="card-pad group flex items-start gap-3 rounded-2xl border border-line bg-surface shadow-card transition duration-150 hover:-translate-y-0.5 hover:border-primary-soft hover:shadow-lift"
      >
        <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-tint text-primary">
          <ScenarioIcon name={scenario.icon} className="size-5" />
        </span>
        <span className="min-w-0">
          <span className="block font-semibold group-hover:text-primary-dark">{scenario.titleUz}</span>
          <span className="mt-0.5 line-clamp-2 block text-sm text-muted">{scenario.descriptionUz}</span>
        </span>
      </Link>
    );
  }
  return (
    <article data-testid="scenario-card" data-slug={scenario.slug} className="card-pad flex flex-col rounded-2xl border border-line bg-surface shadow-card transition duration-150 hover:-translate-y-0.5 hover:shadow-lift">
      <div className="flex items-start justify-between gap-3">
        <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-tint text-primary">
          <ScenarioIcon name={scenario.icon} className="size-6" />
        </span>
        <div className="flex flex-wrap justify-end gap-1.5">
          <Badge tone="primary">{ACTOR_LABEL[scenario.actor]}</Badge>
          <Badge>{CATEGORY_LABEL[scenario.category]}</Badge>
        </div>
      </div>
      <h3 className="mt-3 text-lg leading-snug font-bold">
        <Link href={href} className="hover:text-primary-dark">
          {scenario.titleUz}
        </Link>
      </h3>
      <p className="mt-1 line-clamp-2 text-sm text-muted">{scenario.descriptionUz}</p>
      {scenario.questions[0] && (
        <p className="mt-3 rounded-xl bg-bg px-3 py-2 text-[13px]">
          <span className="font-semibold">Nimani tekshirasiz? </span>
          <span className="text-muted">{scenario.questions[0]}</span>
        </p>
      )}
      <div className="mt-auto flex flex-wrap gap-2 pt-4">
        <ButtonLink href={href} size="sm" data-testid="scenario-more">
          Batafsil <ArrowRight className="size-4" aria-hidden />
        </ButtonLink>
        <ButtonLink href={`/dalillar/yangi?holat=${scenario.slug}`} size="sm" variant="outline" data-testid="scenario-new-case">
          Yangi ish
        </ButtonLink>
      </div>
    </article>
  );
}
