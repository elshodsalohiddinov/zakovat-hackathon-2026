"use client";

import { useParams } from "next/navigation";
import { CircleHelp, ListChecks, Route, ShieldAlert, ShieldCheck } from "lucide-react";
import { Badge, Breadcrumbs, ButtonLink, Callout, Card, Container, EmptyState, Skeleton } from "@/components/ui/basic";
import { ScenarioIcon } from "@/components/layout/brand";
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
    <Container className="py-8 sm:py-10">
      <Breadcrumbs items={[{ label: "Bosh sahifa", href: "/" }, { label: "Holatlar", href: "/holatlar" }, { label: scenario.titleUz }]} />
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
        <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-primary text-white shadow-card">
          <ScenarioIcon name={scenario.icon} className="size-7" />
        </span>
        <div className="min-w-0">
          <div className="mb-1.5 flex flex-wrap gap-1.5">
            <Badge tone="primary">{ACTOR_LABEL[scenario.actor]}</Badge>
            <Badge>{CATEGORY_LABEL[scenario.category]}</Badge>
          </div>
          <h1 className="text-[26px] leading-tight font-bold tracking-tight sm:text-[32px]" data-testid="scenario-title">
            {scenario.titleUz}
          </h1>
          <p className="mt-2 max-w-2xl text-[15px] text-muted">{scenario.descriptionUz}</p>
        </div>
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-3">
        <Card>
          <h2 className="flex items-center gap-2 font-bold">
            <ShieldAlert className="size-5 text-danger" aria-hidden /> Qanday xavf bor?
          </h2>
          <p className="mt-2 text-sm text-muted">{scenario.fullDescUz}</p>
        </Card>
        <Card>
          <h2 className="flex items-center gap-2 font-bold">
            <ShieldCheck className="size-5 text-success" aria-hidden /> Nimani bilamiz?
          </h2>
          <List items={scenario.knownUz} />
        </Card>
        <Card>
          <h2 className="flex items-center gap-2 font-bold">
            <CircleHelp className="size-5 text-warning" aria-hidden /> Nimani bilmaymiz?
          </h2>
          <List items={scenario.unknownUz} />
        </Card>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-12">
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
          <Callout tone="neutral">Bu sahifa huquqiy yoki moliyaviy maslahat emas. Qaror qabul qilishda rasmiy manbalarga tayaning.</Callout>
        </aside>
      </div>
    </Container>
  );
}
