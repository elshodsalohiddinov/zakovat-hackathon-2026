"use client";

import { useParams } from "next/navigation";
import { CircleHelp, ListChecks, Route, ShieldAlert, ShieldCheck } from "lucide-react";
import { Badge, Breadcrumbs, ButtonLink, Card, Container, EmptyState, Skeleton } from "@/components/ui/basic";
import { ScenarioTile } from "@/components/layout/brand";
import { ReceiptCheck } from "@/features/checks/ReceiptCheck";
import { UrlQrCheck } from "@/features/checks/UrlQrCheck";
import { MessageCheck } from "@/features/checks/MessageCheck";
import { ScenarioForm } from "@/features/scenarios/ScenarioForm";
import { useScenarioRows } from "@/lib/db/hooks";
import { DEFAULT_SCENARIOS } from "@/data/default-scenarios";
import { ACTOR_LABEL, CATEGORY_LABEL } from "@/lib/format";

const CHECK_TAB: Record<string, string> = { receipt: "chek", qr: "havola", url: "havola", message: "xabar", form: "xabar" };

function List({ items }: { items: string[] }) {
  return (
    <ul className="mt-2 space-y-1.5 text-sm text-muted">
      {items.map((x) => (
        <li key={x} className="flex gap-2">
          <span className="mt-2 size-1.5 shrink-0 rounded-full bg-primary-soft" aria-hidden />
          <span>{x}</span>
        </li>
      ))}
    </ul>
  );
}

export function ScenarioDetail() {
  const { slug } = useParams<{ slug: string }>();
  const rows = useScenarioRows();
  const scenario = (rows ?? DEFAULT_SCENARIOS).find((s) => s.slug === slug);

  if (!scenario && rows === undefined) {
    return (
      <Container className="py-10">
        <Skeleton className="h-96" />
      </Container>
    );
  }

  if (!scenario) {
    return (
      <Container className="py-12">
        <EmptyState icon={<CircleHelp className="size-6" aria-hidden />} title="Bunday holat topilmadi" text="Havola eskirgan yoki holat o‘chirilgan bo‘lishi mumkin." action={<ButtonLink href="/holatlar">Barcha holatlar</ButtonLink>} />
      </Container>
    );
  }
  if (scenario.status === "archived") {
    return (
      <Container className="py-12">
        <EmptyState icon={<CircleHelp className="size-6" aria-hidden />} title="Bu holat arxivlangan" text="U katalogda ko‘rsatilmaydi. Avval saqlangan ishlaringiz o‘z joyida turibdi." action={<ButtonLink href="/holatlar">Faol holatlar</ButtonLink>} />
      </Container>
    );
  }

  return (
    <Container className="py-6 sm:py-8">
      <Breadcrumbs items={[{ label: "Bosh sahifa", href: "/" }, { label: "Holatlar", href: "/holatlar" }, { label: scenario.titleUz }]} />
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
        <ScenarioTile name={scenario.icon} size="lg" />
        <div className="min-w-0">
          <div className="mb-1.5 flex flex-wrap gap-1.5">
            <Badge tone="primary">{ACTOR_LABEL[scenario.actor]}</Badge>
            <Badge>{CATEGORY_LABEL[scenario.category]}</Badge>
          </div>
          <h1 className="text-[24px] leading-tight font-bold tracking-tight sm:text-[30px]" data-testid="scenario-title">
            {scenario.titleUz}
          </h1>
          <p className="mt-1.5 max-w-2xl text-[15px] text-muted">{scenario.descriptionUz}</p>
        </div>
      </div>

      <Card className="mt-5" pad={false} data-testid="scenario-info">
        <div className="grid divide-y divide-line md:grid-cols-3 md:divide-x md:divide-y-0">
          <section className="p-4">
            <h2 className="flex items-center gap-2 text-[15px] font-bold">
              <ShieldAlert className="size-5 text-danger" aria-hidden /> Qanday xavf bor?
            </h2>
            <p className="mt-1.5 text-sm text-muted">{scenario.fullDescUz}</p>
          </section>
          <section className="p-4">
            <h2 className="flex items-center gap-2 text-[15px] font-bold">
              <ShieldCheck className="size-5 text-success" aria-hidden /> Nimani bilamiz?
            </h2>
            <List items={scenario.knownUz} />
          </section>
          <section className="p-4">
            <h2 className="flex items-center gap-2 text-[15px] font-bold">
              <CircleHelp className="size-5 text-warning" aria-hidden /> Nimani bilmaymiz?
            </h2>
            <List items={scenario.unknownUz} />
          </section>
        </div>
      </Card>

      <div className="mt-5 grid gap-5 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-8">
          {scenario.checkKind === "receipt" && <ReceiptCheck scenarioSlug={scenario.slug} />}
          {scenario.checkKind === "qr" && <UrlQrCheck initialMode="qr" scenarioSlug={scenario.slug} scenarioId={scenario.id} />}
          {scenario.checkKind === "url" && <UrlQrCheck scenarioSlug={scenario.slug} scenarioId={scenario.id} />}
          {scenario.checkKind === "message" && <MessageCheck scenarioSlug={scenario.slug} scenarioId={scenario.id} />}
          {scenario.checkKind === "form" && <ScenarioForm scenario={scenario} />}
        </div>
        <aside className="space-y-4 lg:col-span-4">
          {scenario.questions.length > 0 && (
            <Card>
              <h2 className="flex items-center gap-2 font-bold">
                <CircleHelp className="size-5 text-primary" aria-hidden /> Nimani tekshirasiz?
              </h2>
              <List items={scenario.questions} />
            </Card>
          )}
          <Card>
            <h2 className="flex items-center gap-2 font-bold">
              <ListChecks className="size-5 text-primary" aria-hidden /> Kerakli dalillar
            </h2>
            <List items={scenario.evidenceChecklist} />
          </Card>
          <Card>
            <h2 className="flex items-center gap-2 font-bold">
              <Route className="size-5 text-primary" aria-hidden /> Xavfsiz keyingi qadamlar
            </h2>
            <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-sm text-muted">
              {scenario.nextSteps.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ol>
          </Card>
          <div className="flex flex-col gap-2">
            <ButtonLink href={`/dalillar/yangi?holat=${scenario.slug}`} data-testid="open-case-cta">
              Ish ochish
            </ButtonLink>
            <ButtonLink href={`/tekshiruv?tab=${CHECK_TAB[scenario.checkKind]}`} variant="outline">
              Tekshiruv markaziga o‘tish
            </ButtonLink>
          </div>
          <p className="px-1 text-xs text-muted">Bu sahifa huquqiy yoki moliyaviy maslahat emas. Qaror qabul qilishda rasmiy manbalarga tayaning.</p>
        </aside>
      </div>
    </Container>
  );
}
