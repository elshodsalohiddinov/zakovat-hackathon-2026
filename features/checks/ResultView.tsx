"use client";

import { CircleAlert, CircleCheck, CircleHelp, ExternalLink, Info, TriangleAlert } from "lucide-react";
import type { AnalysisResult, Severity, Source } from "@/types/domain";
import { Badge, Callout, Card, cx } from "@/components/ui/basic";
import { LEVEL_LABEL, SEVERITY_LABEL, fmtDateTime } from "@/lib/format";
import { compareLabel } from "@/lib/receipt/compare";

const SEV_TONE: Record<Severity, "neutral" | "warning" | "danger"> = { info: "neutral", caution: "warning", high: "danger" };
const SEV_ICON: Record<Severity, React.ReactNode> = {
  info: <Info className="size-3.5" aria-hidden />,
  caution: <TriangleAlert className="size-3.5" aria-hidden />,
  high: <CircleAlert className="size-3.5" aria-hidden />,
};

export function resultHeadline(result: AnalysisResult): string {
  if (result.kind === "receipt") return compareLabel(result.compare);
  if (result.state === "findings") return "Shubhali belgilar bor";
  if (result.state === "no-findings") return "Hozircha belgi topilmadi";
  return "Yetarli ma’lumot yo‘q";
}

function intro(result: AnalysisResult): string {
  if (result.kind === "receipt") {
    if (result.compare === "MATCH") return "Siz kiritgan chek va bank ilovasi ma’lumotlari bir-biriga mos. Bu bankdan olingan tasdiq emas.";
    if (result.compare === "MISMATCH") return "Siz kiritgan ma’lumotlar orasida nomuvofiqlik bor. Mahsulotni topshirishdan oldin kirimni bank ilovasida tekshiring.";
    return "Bankdan tasdiq olinmadi. To‘lovni bankning rasmiy ilovasida yoki hisobvarag‘ingizda mustaqil tekshiring.";
  }
  if (result.state === "findings") return "Quyidagi shubhali belgilar topildi. Bu holatni to‘liq tasdiqlovchi xulosa emas.";
  if (result.state === "no-findings") return "Ko‘rib chiqilgan matnda belgi topilmadi. Bu xavfsizlik kafolati emas.";
  return "Tekshirish uchun ma’lumot yetarli emas.";
}

export function ResultView({ result, sources = [], compact }: { result: AnalysisResult; sources?: Source[]; compact?: boolean }) {
  const tone = result.state === "findings" ? (result.level === "high" ? "danger" : "warning") : result.state === "no-findings" ? "success" : "neutral";
  const Icon = result.state === "findings" ? CircleAlert : result.state === "no-findings" ? CircleCheck : CircleHelp;
  const toneClass = { danger: "bg-danger-bg text-danger", warning: "bg-warning-bg text-warning", success: "bg-success-bg text-success", neutral: "bg-bg text-muted" }[tone];

  return (
    <Card className="animate-fade-up" data-testid="result" data-state={result.state} data-compare={result.compare ?? ""} pad={!compact}>
      <div className={cx("flex items-start gap-3", compact && "p-4")}>
        <span className={cx("grid size-11 shrink-0 place-items-center rounded-xl", toneClass)}>
          <Icon className="size-6" aria-hidden />
        </span>
        <div className="min-w-0">
          <h3 className="text-lg leading-snug font-bold" data-testid="result-headline">
            {resultHeadline(result)}
          </h3>
          <p className="mt-0.5 text-sm text-muted">{intro(result)}</p>
          {result.findings.length > 0 && (
            <p className="mt-2 text-sm font-semibold" data-testid="result-count">
              Aniqlangan belgilar: {result.findings.length} ta{result.level ? ` · Ehtiyot darajasi: ${LEVEL_LABEL[result.level]}` : ""}
            </p>
          )}
        </div>
      </div>

      {result.findings.length > 0 && (
        <ul className={cx("mt-4 space-y-3", compact && "px-4")}>
          {result.findings.map((f, i) => {
            const source = f.sourceId ? sources.find((s) => s.id === f.sourceId && s.enabled) : undefined;
            return (
              <li key={`${f.ruleId}-${i}`} className="rounded-xl border border-line bg-bg/60 p-3.5" data-testid="finding" data-rule={f.ruleId}>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-semibold">{f.title}</p>
                  <Badge tone={SEV_TONE[f.severity]} icon={SEV_ICON[f.severity]}>
                    {SEVERITY_LABEL[f.severity]}
                  </Badge>
                </div>
                {f.snippet && (
                  <p className="mt-2 rounded-lg border border-line bg-surface px-3 py-2 font-mono text-[13px] break-words text-ink">
                    <span className="sr-only">Topilgan joy: </span>«{f.snippet}»
                  </p>
                )}
                <dl className="mt-2 space-y-1.5 text-sm">
                  <div>
                    <dt className="inline font-semibold">Nega muhim: </dt>
                    <dd className="inline text-muted">{f.reason}</dd>
                  </div>
                  <div>
                    <dt className="inline font-semibold">Tavsiya: </dt>
                    <dd className="inline text-muted">{f.advice}</dd>
                  </div>
                </dl>
                <p className="mt-2 text-xs text-muted">
                  {source ? (
                    <a href={source.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-semibold text-primary hover:underline">
                      Manba: {source.publisher} ({source.status === "reviewed" ? "ko‘rib chiqilgan" : "tekshirilsin"}) <ExternalLink className="size-3" aria-hidden />
                    </a>
                  ) : (
                    "Umumiy maslahat (rasmiy manbaga bog‘lanmagan)"
                  )}
                </p>
              </li>
            );
          })}
        </ul>
      )}

      {result.details.length > 0 && (
        <dl className={cx("mt-4 divide-y divide-line rounded-xl border border-line text-sm", compact && "mx-4")}>
          {result.details.map((d) => (
            <div key={d.label} className="grid gap-0.5 px-3.5 py-2 sm:grid-cols-[200px_1fr] sm:gap-3">
              <dt className="text-muted">{d.label}</dt>
              <dd className="font-medium break-all" data-testid={`detail-${d.label}`}>
                {d.value}
              </dd>
            </div>
          ))}
        </dl>
      )}

      <div className={cx("mt-4", compact && "px-4 pb-4")}>
        <Callout tone={result.kind === "receipt" ? "warning" : "neutral"} title="Cheklovlar">
          <ul className="list-disc space-y-0.5 pl-4" data-testid="limitations">
            {result.limitations.map((l) => (
              <li key={l}>{l}</li>
            ))}
          </ul>
        </Callout>
        <p className="mt-2 text-xs text-muted">
          Qoidalar dvigateli v{result.engineVersion} · {fmtDateTime(result.generatedAt)} · Tekshiruv faqat shu brauzerda bajarildi
        </p>
      </div>
    </Card>
  );
}
