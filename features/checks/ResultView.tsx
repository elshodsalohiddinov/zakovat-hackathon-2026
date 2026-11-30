"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";
import { ChevronDown, CircleAlert, CircleCheck, CircleHelp, ExternalLink, Info, Route, ScanSearch, TriangleAlert } from "lucide-react";
import type { AnalysisResult, Finding, Severity, Source } from "@/types/domain";
import { Badge, cx } from "@/components/ui/basic";
import { SEVERITY_LABEL, fmtDateTime } from "@/lib/format";
import { compareLabel } from "@/lib/receipt/compare";
import { overallHeadline, overallSummary, sourceLine } from "@/lib/scan/overall";

const SEV_TONE: Record<Severity, "neutral" | "warning" | "danger"> = { info: "neutral", caution: "warning", high: "danger" };
const SEV_ICON: Record<Severity, ReactNode> = {
  info: <Info className="size-3.5" aria-hidden />,
  caution: <TriangleAlert className="size-3.5" aria-hidden />,
  high: <CircleAlert className="size-3.5" aria-hidden />,
};

export function resultHeadline(result: AnalysisResult): string {
  if (result.kind === "receipt") return compareLabel(result.compare);
  if (result.scan) return overallHeadline(result);
  const n = result.findings.length;
  if (result.state === "findings") return result.level === "high" ? `Ehtiyot bo‘ling — ${n} ta xavf belgisi topildi` : `Diqqat qiling — ${n} ta belgi topildi`;
  if (result.state === "no-findings") return "Belgi topilmadi";
  return "Ma’lumot yetarli emas";
}

function summary(result: AnalysisResult): string {
  if (result.kind === "receipt") {
    if (result.compare === "MATCH") return "Bank tomonidan tasdiqlanmagan — faqat siz kiritgan maydonlar solishtirildi.";
    if (result.compare === "MISMATCH") return "Kiritilgan ma’lumotlar orasida farq bor. Bu firibgarlik hukmi emas, lekin mahsulotni topshirishdan oldin tekshiring.";
    return "Bank ilovangizda kirimni o‘zingiz tekshirib, ko‘rgan ma’lumotingizni kiriting.";
  }
  if (result.scan) return overallSummary(result);
  if (result.state === "findings") return "Bu xulosa emas va foiz emas — matndagi aniq belgilar ro‘yxati.";
  if (result.state === "no-findings") return "Ko‘rib chiqilgan matnda belgi topilmadi. Bu xavfsizlik kafolati emas.";
  return result.limitations[0] ?? "Tekshirish uchun ma’lumot yetarli emas.";
}

function nextStep(result: AnalysisResult): string {
  if (result.kind === "receipt") {
    if (result.compare === "MATCH") return "Pul tushganini bank ilovangizda yana bir bor ko‘ring va shundan keyingina mahsulotni topshiring.";
    if (result.compare === "MISMATCH") return "Mahsulotni topshirmang. Bank ilovasida kirimni tekshiring va yozishmani dalil sifatida saqlang.";
    return "Bank ilovangizni o‘zingiz oching (xabardagi havola orqali emas) va kirim bor-yo‘qligini tekshiring.";
  }
  if (result.scan?.overall === "known_malicious") return "Havolani ochmang, hech kimga yubormang. Agar ochgan bo‘lsangiz va ma’lumot kiritgan bo‘lsangiz — parolni almashtiring va bankingizga rasmiy raqam orqali murojaat qiling.";
  const top = [...result.findings].sort((a, b) => (a.severity === "high" ? -1 : 0) - (b.severity === "high" ? -1 : 0))[0];
  if (top) return top.advice;
  if (result.state === "no-findings") return "Pul, kod yoki karta ma’lumoti so‘ralgan bo‘lsa, baribir xizmatning rasmiy kanali orqali o‘zingiz tekshiring.";
  return "Matn yoki manzilni to‘liq kiriting va qayta tekshiring.";
}

function FindingItem({ f, sources, open }: { f: Finding; sources: Source[]; open?: boolean }) {
  const source = f.sourceId ? sources.find((s) => s.id === f.sourceId && s.enabled) : undefined;
  return (
    <li data-testid="finding" data-rule={f.ruleId}>
      <details className="group rounded-xl border border-line bg-bg/50 open:bg-surface" open={open}>
        <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 px-3 py-2">
          <span className="min-w-0 flex-1 text-[14px] leading-snug font-semibold">{f.title}</span>
          <Badge tone={SEV_TONE[f.severity]} icon={SEV_ICON[f.severity]}>
            {SEVERITY_LABEL[f.severity]}
          </Badge>
          <ChevronDown className="size-4 shrink-0 text-muted transition-transform group-open:rotate-180" aria-hidden />
        </summary>
        <div className="space-y-1.5 px-3 pb-3 text-[13.5px]">
          {f.snippet && (
            <p className="line-clamp-3 rounded-lg border border-line bg-surface px-2.5 py-1.5 font-mono text-[12.5px] break-words text-ink">
              <span className="sr-only">Topilgan joy: </span>«{f.snippet}»
            </p>
          )}
          <p>
            <span className="font-semibold">Nega muhim: </span>
            <span className="text-muted">{f.reason}</span>
          </p>
          <p>
            <span className="font-semibold">Tavsiya: </span>
            <span className="text-muted">{f.advice}</span>
          </p>
          <p className="text-xs text-muted">
            {source ? (
              <a href={source.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-semibold text-primary hover:underline">
                Manba: {source.publisher} ({source.status === "reviewed" ? "ko‘rib chiqilgan" : "tekshirilsin"}) <ExternalLink className="size-3" aria-hidden />
              </a>
            ) : (
              `Qoida: ${f.ruleId} · umumiy maslahat`
            )}
          </p>
        </div>
      </details>
    </li>
  );
}

interface Props {
  result: AnalysisResult;
  sources?: Source[];
  children?: ReactNode;
  actions?: ReactNode;
  /** Yangi natija chiqqanda mobil ekranda unga yumshoq o'tish va fokus. */
  focusOnMount?: boolean;
  compact?: boolean;
}

export function ResultView({ result, sources = [], children, actions, focusOnMount, compact }: Props) {
  const headRef = useRef<HTMLHeadingElement>(null);
  const [showAll, setShowAll] = useState(false);
  const scan = result.scan;
  // Havola/QR: «belgi topilmadi» yashil «xavfsiz» bo'lib ko'rinmasligi kerak — neytral rang.
  const tone = scan
    ? scan.overall === "known_malicious" || (scan.overall === "suspicious" && result.level === "high")
      ? "danger"
      : scan.overall === "suspicious"
        ? "warning"
        : "neutral"
    : result.kind === "receipt"
      ? result.compare === "MATCH"
        ? "success"
        : result.compare === "MISMATCH"
          ? "danger"
          : "neutral"
      : result.state === "findings"
        ? result.level === "high"
          ? "danger"
          : "warning"
        : result.state === "no-findings"
          ? "success"
          : "neutral";
  const origin = scan ? sourceLine(result) : null;
  const Icon = tone === "danger" || tone === "warning" ? CircleAlert : tone === "success" ? CircleCheck : CircleHelp;
  const head = { danger: "bg-danger-bg text-danger", warning: "bg-warning-bg text-warning", success: "bg-success-bg text-success", neutral: "bg-bg text-muted" }[tone];
  const visible = showAll ? result.findings : result.findings.slice(0, 3);

  useEffect(() => {
    if (!focusOnMount || typeof window === "undefined" || window.innerWidth >= 1024) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.dataset.reduceMotion === "true";
    headRef.current?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    headRef.current?.focus({ preventScroll: true });
  }, [focusOnMount]);

  return (
    <section
      className="animate-fade-up scroll-mt-20 overflow-hidden rounded-2xl border border-line bg-surface shadow-card"
      data-testid="result"
      data-state={result.state}
      data-compare={result.compare ?? ""}
      data-overall={scan?.overall ?? ""}
      aria-live="polite"
    >
      <header className={cx("flex items-start gap-3 px-4 py-3.5", head)}>
        <Icon className="mt-0.5 size-6 shrink-0" aria-hidden />
        <div className="min-w-0 text-ink">
          <h2 ref={headRef} tabIndex={-1} className="text-[17px] leading-snug font-bold outline-none" data-testid="result-headline">
            {resultHeadline(result)}
          </h2>
          <p className="mt-0.5 text-[13.5px] text-ink/80">{summary(result)}</p>
          {origin && (
            <p className="mt-1.5 text-[12px] text-ink/70" data-testid="result-sources">
              Manba: {origin.local} · Tashqi baza: <span data-testid="result-external">{origin.external}</span> · {fmtDateTime(result.generatedAt)}
            </p>
          )}
        </div>
      </header>

      <div className={cx("space-y-4 p-4", compact && "space-y-3 p-3")}>
        {children}

        {result.findings.length > 0 && (
          <div>
            <h3 className="mb-2 flex items-center gap-2 text-sm font-bold">
              <ScanSearch className="size-4 text-primary" aria-hidden /> Nima aniqlandi
              <span className="text-xs font-semibold text-muted" data-testid="result-count">
                ({result.findings.length} ta belgi{result.level ? `, ehtiyot darajasi: ${result.level === "high" ? "yuqori" : result.level === "caution" ? "o‘rtacha" : "past"}` : ""})
              </span>
            </h3>
            <ul className="space-y-2">
              {visible.map((f, i) => (
                <FindingItem key={`${f.ruleId}-${i}`} f={f} sources={sources} open={i === 0} />
              ))}
            </ul>
            {result.findings.length > 3 && (
              <button type="button" onClick={() => setShowAll((v) => !v)} className="mt-2 inline-flex min-h-9 items-center gap-1 text-sm font-semibold text-primary hover:underline" aria-expanded={showAll} data-testid="findings-more">
                {showAll ? "Kamroq ko‘rsatish" : `Yana ${result.findings.length - 3} ta belgi`}
                <ChevronDown className={cx("size-4 transition-transform", showAll && "rotate-180")} aria-hidden />
              </button>
            )}
          </div>
        )}

        {result.details.length > 0 &&
          (() => {
            const dl = (
              <dl className="grid gap-x-3 gap-y-1.5 rounded-xl border border-line p-3 text-[13px] sm:grid-cols-[140px_1fr]">
                {result.details.map((d) => (
                  <div key={d.label} className="contents">
                    <dt className="text-muted">{d.label}</dt>
                    <dd className="min-w-0 font-medium break-all" data-testid={`detail-${d.label}`}>
                      {d.value}
                    </dd>
                  </div>
                ))}
              </dl>
            );
            return scan ? (
              <details className="group" data-testid="result-details">
                <summary className="flex min-h-10 cursor-pointer list-none items-center gap-1.5 text-sm font-bold">
                  Batafsil dalillar va texnik tafsilotlar
                  <ChevronDown className="size-4 text-muted transition-transform group-open:rotate-180" aria-hidden />
                </summary>
                <div className="mt-1">{dl}</div>
              </details>
            ) : (
              dl
            );
          })()}

        <div className="rounded-xl bg-bg p-3">
          <h3 className="text-sm font-bold">Nima tekshirilmadi</h3>
          <ul className="mt-1 list-disc space-y-0.5 pl-4 text-[13px] text-muted" data-testid="limitations">
            {result.limitations.map((l) => (
              <li key={l}>{l}</li>
            ))}
          </ul>
        </div>

        <div className="flex items-start gap-2.5 rounded-xl border border-primary-line bg-tint/50 p-3">
          <Route className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
          <p className="text-[13.5px]">
            <span className="font-bold">Nima qilish kerak: </span>
            <span data-testid="result-next">{nextStep(result)}</span>
          </p>
        </div>

        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
        <p className="text-[11.5px] text-muted">
          Qoidalar dvigateli v{result.engineVersion} · {fmtDateTime(result.generatedAt)} · faqat shu brauzerda bajarildi
        </p>
      </div>
    </section>
  );
}

/** Tekshiruv markazida: forma 7/12 + natija/yordam 5/12. Holat sahifasida (split=false) — ustma-ust. */
export function CheckLayout({ split, form, side }: { split?: boolean; form: ReactNode; side: ReactNode }) {
  return (
    <div className={cx("grid gap-5", split && "lg:grid-cols-12 lg:items-start")}>
      <div className={cx("min-w-0 space-y-4", split && "lg:col-span-7")}>{form}</div>
      {side && <div className={cx("min-w-0 space-y-3", split && "lg:sticky lg:top-20 lg:col-span-5")}>{side}</div>}
    </div>
  );
}

/** Natija hali yo'q paytda o'ng ustundagi bitta ixcham yordam kartasi (takroriy bannerlar o'rniga). */
export function CheckHelp({ title, checks, notChecked }: { title: string; checks: string[]; notChecked: string[] }) {
  return (
    <aside className="rounded-2xl border border-line bg-surface p-4 shadow-card" data-testid="check-help">
      <p className="text-sm font-bold">{title}</p>
      <ul className="mt-2 space-y-1.5 text-[13.5px]">
        {checks.map((c) => (
          <li key={c} className="flex gap-2">
            <CircleCheck className="mt-0.5 size-4 shrink-0 text-success" aria-hidden /> {c}
          </li>
        ))}
      </ul>
      <p className="mt-3 text-sm font-bold">Tekshirilmaydi</p>
      <ul className="mt-1.5 space-y-1.5 text-[13.5px] text-muted">
        {notChecked.map((c) => (
          <li key={c} className="flex gap-2">
            <CircleHelp className="mt-0.5 size-4 shrink-0" aria-hidden /> {c}
          </li>
        ))}
      </ul>
    </aside>
  );
}
