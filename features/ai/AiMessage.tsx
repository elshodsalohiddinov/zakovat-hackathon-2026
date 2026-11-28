"use client";

import { useMemo, useState } from "react";
import { ShieldCheck } from "lucide-react";
import { Badge, Button } from "@/components/ui/basic";
import type { MessageAnalysis } from "@/lib/ai/schemas";
import { HIT_LABEL, redactText } from "@/lib/ai/redact";
import { SEVERITY_LABEL } from "@/lib/format";
import { AiBadge, AiConsent, AiDisclaimer, AiErrorBox, AiRunBar, AiSection } from "@/features/ai/AiParts";
import { useAiRequest, useAiStatus } from "@/features/ai/client";
import { messageToResult } from "@/features/ai/convert";
import { SaveToCaseDialog } from "@/features/checks/SaveToCaseDialog";

const SEV_TONE = { info: "neutral", caution: "warning", high: "danger" } as const;

export function AiMessage({ text, platform, localCount, scenarioSlug }: { text: string; platform: string; localCount?: number; scenarioSlug?: string }) {
  const status = useAiStatus();
  const req = useAiRequest<MessageAnalysis>();
  const [consent, setConsent] = useState(false);
  const [saveOpen, setSaveOpen] = useState(false);
  const masked = useMemo(() => redactText(text), [text]);
  const ready = Boolean(status?.enabled && consent && masked.text.trim().length >= 3);
  const plat = (["SMS", "Telegram", "Instagram", "Email"].includes(platform) ? platform : "Boshqa") as "SMS";

  const run = () => (ready ? req.run("message", { consent: true, platform: plat, text: masked.text }) : null);
  const d = req.result?.data;
  const result = d && req.result ? messageToResult(d, req.result.meta.model) : null;

  return (
    <AiSection status={status} title="AI bilan xabarni tahlil qilish (Gemini)" testId="ai-message">
      {text.trim().length < 3 ? (
        <p className="text-[13px] text-muted">AI tahlili uchun yuqoriga matn yozing.</p>
      ) : (
        <>
          <div>
            <p className="mb-1 flex flex-wrap items-center gap-1.5 text-[13px] font-semibold">
              Yuboriladigan matn (maskalangan)
              {masked.hits.map((h) => (
                <Badge key={h.kind} tone="primary">
                  {HIT_LABEL[h.kind]}: {h.count}
                </Badge>
              ))}
            </p>
            <pre className="max-h-32 overflow-auto rounded-xl border border-line bg-bg p-2.5 font-mono text-[12.5px] break-words whitespace-pre-wrap" data-testid="ai-masked-text">
              {masked.text}
            </pre>
          </div>
          <AiConsent checked={consent} onChange={setConsent} what="Yuqoridagi maskalangan matn" />
          <AiRunBar busy={req.busy} disabled={!ready} onRun={run} onCancel={req.cancel} testId="ai-message-run" />
        </>
      )}
      {req.error && <AiErrorBox code={req.error.code} message={req.error.message} onRetry={run} />}
      {d && result && (
        <div className="space-y-2.5" data-testid="ai-message-result" aria-live="polite">
          <div className="flex flex-wrap items-center gap-2">
            <AiBadge model={req.result?.meta.model} />
            <span className="text-xs text-muted" data-testid="ai-compare">
              Lokal qoidalar: {localCount ?? "—"} ta belgi · AI: {d.observedRedFlags.length} ta belgi
            </span>
          </div>
          <p className="text-[14px]">{d.summary}</p>
          {d.observedRedFlags.length > 0 && (
            <ul className="space-y-2">
              {d.observedRedFlags.map((f, i) => (
                <li key={i} className="rounded-xl border border-line p-2.5 text-[13.5px]" data-testid="ai-flag">
                  <p className="flex items-start justify-between gap-2 font-semibold">
                    {f.label} <Badge tone={SEV_TONE[f.severity]}>{SEVERITY_LABEL[f.severity]}</Badge>
                  </p>
                  <p className="mt-1 rounded-lg bg-bg px-2 py-1 font-mono text-[12.5px] break-words">«{f.excerpt}»</p>
                  <p className="mt-1 text-muted">{f.explanation}</p>
                  <p className="mt-1">
                    <b>Xavfsiz qadam:</b> {f.safeNextStep}
                  </p>
                </li>
              ))}
            </ul>
          )}
          {d.saferActions.length > 0 && (
            <ul className="space-y-1 text-[13px]">
              {d.saferActions.map((a) => (
                <li key={a} className="flex gap-1.5">
                  <ShieldCheck className="mt-0.5 size-4 shrink-0 text-success" aria-hidden /> {a}
                </li>
              ))}
            </ul>
          )}
          {d.unknowns.length > 0 && <p className="text-[13px] text-muted">Noma’lum: {d.unknowns.join("; ")}</p>}
          {req.result?.notices?.map((n) => (
            <p key={n} className="text-xs text-warning">
              {n}
            </p>
          ))}
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={() => setSaveOpen(true)} data-testid="ai-message-save">
              AI natijasini dalilga saqlash
            </Button>
          </div>
          <AiDisclaimer />
        </div>
      )}
      {saveOpen && result && (
        <SaveToCaseDialog open onClose={() => setSaveOpen(false)} result={result} inputSummary={`${platform} xabari (maskalangan, AI tahlili): ${masked.text.slice(0, 380)}`} scenarioSlug={scenarioSlug ?? "ijtimoiy-tarmoq"} defaultTitle={`Shubhali ${platform} xabari (AI tahlili)`} />
      )}
    </AiSection>
  );
}
