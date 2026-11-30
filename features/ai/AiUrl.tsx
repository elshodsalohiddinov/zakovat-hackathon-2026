"use client";

import { useMemo, useState } from "react";
import type { AnalysisResult } from "@/types/domain";
import { Button } from "@/components/ui/basic";
import type { UrlExplanationResult } from "@/lib/ai/schemas";
import { sanitizeUrlForAi } from "@/lib/ai/redact";
import { AiBadge, AiConsent, AiDisclaimer, AiErrorBox, AiRunBar, AiSection } from "@/features/ai/AiParts";
import { useAiRequest, useAiStatus } from "@/features/ai/client";
import { urlToResult } from "@/features/ai/convert";
import { SaveToCaseDialog } from "@/features/checks/SaveToCaseDialog";

/** AI sharhi: faqat lokal dalillar va (bo'lsa) tashqi baza javobini izohlaydi. Alohida rozilik + alohida tugma. */
export function AiUrl({ raw, result, qrKind, scenarioSlug }: { raw: string; result: AnalysisResult; qrKind?: string; scenarioSlug?: string }) {
  const status = useAiStatus();
  const req = useAiRequest<UrlExplanationResult>();
  const [consent, setConsent] = useState(false);
  const [saveOpen, setSaveOpen] = useState(false);
  const clean = useMemo(() => sanitizeUrlForAi(raw), [raw]);
  const ready = Boolean(status?.enabled && consent);
  const ext = result.scan?.external;
  const run = () =>
    ready
      ? req.run("url", {
          consent: true,
          url: clean,
          evidence: result.findings.slice(0, 20).map((f) => ({ id: f.ruleId.slice(0, 60), title: f.title.slice(0, 200), severity: f.severity })),
          external: ext && ext.status !== "not_requested" ? { status: ext.status, provider: ext.provider, scope: ext.scope, threats: ext.threats } : undefined,
          qrKind,
        })
      : null;
  const d = req.result?.data;
  const titleOf = (id: string) => (id === "external" ? (ext?.provider ?? "Tashqi baza") : (result.findings.find((f) => f.ruleId === id)?.title ?? id));

  return (
    <AiSection status={status} title="AI sharhi (Gemini) — dalillarni oddiy tilda tushuntirish" testId="ai-url">
      <div>
        <p className="mb-1 text-[13px] font-semibold">Yuboriladi: maskalangan havola va {result.findings.length} ta lokal dalil nomi</p>
        <pre className="overflow-auto rounded-xl border border-line bg-bg p-2.5 font-mono text-[12.5px] break-all whitespace-pre-wrap" data-testid="ai-clean-url">
          {clean}
        </pre>
        <p className="mt-1 text-[12px] text-muted">So‘rov qiymatlari, login va uzun tokenlar olib tashlangan. AI saytni ochmaydi va hukm chiqarmaydi.</p>
      </div>
      <AiConsent checked={consent} onChange={setConsent} what="Maskalangan havola va lokal dalillar" />
      <AiRunBar busy={req.busy} disabled={!ready} onRun={run} onCancel={req.cancel} label="AI sharhini olish" testId="ai-url-run" />
      {req.error && <AiErrorBox code={req.error.code} message={req.error.message} onRetry={run} />}
      {d && req.result && (
        <div className="space-y-2.5" data-testid="ai-url-result" aria-live="polite">
          <AiBadge model={req.result.meta.model} />
          <p className="text-[14px]">{d.summary}</p>
          {d.risks.length > 0 && (
            <ul className="space-y-1.5 text-[13.5px]">
              {d.risks.map((p, i) => (
                <li key={`${p.evidenceId}-${i}`} className="rounded-xl border border-line p-2.5">
                  <b>{p.label}.</b> <span className="text-muted">{p.explanation}</span>
                  <span className="mt-1 block text-[11.5px] text-muted" data-testid="ai-evidence">
                    Dalil: {titleOf(p.evidenceId)} ({p.evidenceId})
                  </span>
                </li>
              ))}
            </ul>
          )}
          {req.result.notices?.map((n) => (
            <p key={n} className="text-[12.5px] text-warning">
              {n}
            </p>
          ))}
          {d.whatKnown.length > 0 && (
            <p className="text-[13px]">
              <b>Ma’lum:</b> {d.whatKnown.join("; ")}
            </p>
          )}
          <p className="text-[13px] text-muted">
            <b>Noma’lum:</b> {[...d.whatUnknown, d.limitation].join("; ")}
          </p>
          {d.safeNextSteps.length > 0 && (
            <p className="text-[13px]">
              <b>Xavfsiz qadamlar:</b> {d.safeNextSteps.join("; ")}
            </p>
          )}
          <Button variant="secondary" onClick={() => setSaveOpen(true)} data-testid="ai-url-save">
            AI sharhini dalilga saqlash
          </Button>
          <AiDisclaimer />
        </div>
      )}
      {saveOpen && d && req.result && (
        <SaveToCaseDialog open onClose={() => setSaveOpen(false)} result={urlToResult(d, req.result.meta.model, qrKind ? "qr" : "url")} inputSummary={`Havola (maskalangan, AI sharhi): ${clean}`} scenarioSlug={scenarioSlug ?? (qrKind ? "qr-kod" : "soxta-dokon")} defaultTitle="Havola tekshiruvi (AI sharhi)" />
      )}
    </AiSection>
  );
}
