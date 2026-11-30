"use client";

import { useEffect, useId, useRef, useState } from "react";
import { DatabaseZap, Loader2, X } from "lucide-react";
import type { AnalysisResult, ExternalCheck } from "@/types/domain";
import { Button, cx } from "@/components/ui/basic";
import { fetchReputationStatus, requestReputation, type ReputationStatus } from "@/lib/scan/provider-client";
import { THREAT_LABEL } from "@/lib/scan/overall";

/** Natija holatini matn bilan (faqat rang emas) ko'rsatadi. «Topilmadi» hech qachon «xavfsiz» deb yozilmaydi. */
export function externalText(e: ExternalCheck): string {
  if (e.status === "checked") {
    const where = e.scope === "host" ? "faqat domen sahifasi" : "to‘liq havola";
    return e.threats?.length
      ? `${e.provider}: ${where} XAVFLI deb qayd etilgan — ${e.threats.map((t) => THREAT_LABEL[t] ?? t).join(", ")}.`
      : `${e.provider}: ${where} bazada topilmadi. Bu xavfsizlik kafolati emas — yangi saytlar ro‘yxatda bo‘lmasligi mumkin.`;
  }
  if (e.status === "blocked_private") return "Ichki yoki lokal manzil — tashqi bazaga yuborilmaydi.";
  if (e.status === "blocked_sensitive") return "Havolada maxfiy ma’lumot bo‘lishi mumkin — to‘liq havola yuborilmadi. Faqat domenni tekshirishingiz mumkin.";
  if (e.status === "unconfigured") return "Tashqi baza ulanmagan — tekshirilmadi.";
  if (e.status === "not_requested") return e.message ?? "Tashqi baza so‘ralmagan.";
  return `Tashqi baza tekshirilmadi: ${e.message ?? "xato"}`;
}

/**
 * Ixtiyoriy tashqi tekshiruv. Ochilganda faqat o'z serverimizdan holat so'raladi; Google'ga so'rov
 * FAQAT rozilik belgilangandan va tugma bosilgandan keyin, DalilBox serveri orqali yuboriladi.
 */
export function ExternalCheckCard({ result, raw, onDone }: { result: AnalysisResult; raw: string; onDone: (e: ExternalCheck) => void }) {
  const scan = result.scan;
  const [status, setStatus] = useState<ReputationStatus | null | undefined>(undefined);
  const [opened, setOpened] = useState(false);
  const [consent, setConsent] = useState(false);
  const [scope, setScope] = useState<"full" | "host">(scan?.sensitive ? "host" : "full");
  const [busy, setBusy] = useState(false);
  const ctrl = useRef<AbortController | null>(null);
  const id = useId();

  useEffect(() => {
    if (!opened) return;
    let alive = true;
    void fetchReputationStatus().then((s) => alive && setStatus(s));
    return () => {
      alive = false;
    };
  }, [opened]);
  useEffect(() => () => ctrl.current?.abort(), []);

  if (!scan?.host) return null;
  const ext = scan.external;
  const blockedPrivate = ext.status === "blocked_private";

  async function run() {
    if (!consent || busy) return;
    setBusy(true);
    ctrl.current = new AbortController();
    const out = await requestReputation(raw, scan?.sensitive ? "host" : scope, ctrl.current.signal);
    setBusy(false);
    onDone(out);
  }

  return (
    <details className="group rounded-2xl border border-line bg-surface shadow-card" data-testid="external-check" onToggle={(e) => e.currentTarget.open && setOpened(true)}>
      <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 px-4 py-2.5" data-testid="external-toggle">
        <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-tint text-primary">
          <DatabaseZap className="size-4" aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[14.5px] font-bold">Tashqi xavf bazasida tekshirish</span>
          <span className="block text-xs text-muted">Ixtiyoriy · faqat roziligingiz bilan · Google Web Risk</span>
        </span>
        <span className="text-sm font-semibold text-primary group-open:hidden">Ochish</span>
        <span className="hidden text-sm font-semibold text-primary group-open:inline">Yopish</span>
      </summary>
      {opened && (
        <div className="space-y-3 border-t border-line px-4 py-3 text-[13.5px]">
          {ext.status !== "not_requested" && (
            <p
              role="status"
              data-testid="external-status"
              data-status={ext.status}
              className={cx("rounded-xl border p-3", ext.status === "checked" && ext.threats?.length ? "border-danger-line bg-danger-bg" : "border-line bg-bg")}
            >
              {externalText(ext)}
              {ext.checkedAt && <span className="block text-[11.5px] text-muted">UTC: {ext.checkedAt}</span>}
            </p>
          )}
          {blockedPrivate ? null : status === undefined ? (
            <p className="text-muted">Holat aniqlanmoqda…</p>
          ) : !status?.configured ? (
            <p className="rounded-xl bg-bg p-3 text-muted" data-testid="external-unconfigured">
              Tashqi baza ulanmagan (serverda kalit sozlanmagan). Natija faqat mahalliy qoidalarga asoslangan — bu «xavf topilmadi» degani emas.
            </p>
          ) : (
            <>
              {scan.sensitive ? (
                <p className="rounded-xl border border-warning-line bg-warning-bg p-3" data-testid="external-sensitive">
                  Havolada maxfiy qism bo‘lishi mumkin, shuning uchun to‘liq havola yuborilmaydi. Faqat <b>{scan.host}</b> domen sahifasi tekshiriladi — bu to‘liq havolaning obro‘si emas.
                </p>
              ) : (
                <fieldset className="flex flex-wrap gap-2" aria-label="Nimani tekshirish">
                  {(["full", "host"] as const).map((s) => (
                    <label key={s} className={cx("inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border px-3", scope === s ? "border-primary bg-tint" : "border-line")}>
                      <input type="radio" name={`${id}-scope`} checked={scope === s} onChange={() => setScope(s)} className="accent-[var(--color-primary)]" data-testid={`external-scope-${s}`} />
                      {s === "full" ? "To‘liq havola" : `Faqat domen (${scan.host})`}
                    </label>
                  ))}
                </fieldset>
              )}
              <label htmlFor={`${id}-consent`} className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-line bg-bg/60 p-3">
                <input id={`${id}-consent`} type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 size-5 shrink-0 accent-[var(--color-primary)]" data-testid="external-consent" />
                <span>
                  <b>Tekshirish uchun {scan.sensitive || scope === "host" ? "domen" : "havola"} DalilBox serveri orqali Google Web Risk xizmatiga yuborilishini tushundim.</b>{" "}
                  <span className="text-muted">Sayt ochilmaydi; so‘rov serverimizda saqlanmaydi.</span>
                </span>
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <Button onClick={run} disabled={!consent || busy} aria-busy={busy} data-testid="external-run">
                  {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <DatabaseZap className="size-4" aria-hidden />}
                  {busy ? "Tekshirilmoqda…" : "Tashqi bazada tekshirish"}
                </Button>
                {busy && (
                  <Button variant="ghost" onClick={() => ctrl.current?.abort()} data-testid="external-cancel">
                    <X className="size-4" aria-hidden /> Bekor qilish
                  </Button>
                )}
              </div>
            </>
          )}
          <p className="text-[12px] text-muted">VirusTotal va sayt xatti-harakatini izolyatsiyada (sandbox) tekshirish — ulanmagan. Bazada yo‘qligi xavf yo‘qligini isbotlamaydi.</p>
        </div>
      )}
    </details>
  );
}
