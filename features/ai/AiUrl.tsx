"use client";

import { useMemo, useState } from "react";
import { Copy } from "lucide-react";
import { Button } from "@/components/ui/basic";
import { useToast } from "@/components/ui/overlay";
import type { UrlExplanation } from "@/lib/ai/schemas";
import { sanitizeUrlForAi } from "@/lib/ai/redact";
import { parseUrlSafe } from "@/lib/rules/url";
import { AiBadge, AiConsent, AiDisclaimer, AiErrorBox, AiRunBar, AiSection } from "@/features/ai/AiParts";
import { useAiRequest, useAiStatus } from "@/features/ai/client";
import { urlToResult } from "@/features/ai/convert";
import { SaveToCaseDialog } from "@/features/checks/SaveToCaseDialog";

export function AiUrl({ raw, localFindings, qrKind, scenarioSlug }: { raw: string; localFindings: string[]; qrKind?: string; scenarioSlug?: string }) {
  const status = useAiStatus();
  const toast = useToast();
  const req = useAiRequest<UrlExplanation>();
  const [consent, setConsent] = useState(false);
  const [saveOpen, setSaveOpen] = useState(false);
  const clean = useMemo(() => sanitizeUrlForAi(raw), [raw]);
  const host = parseUrlSafe(raw)?.hostname ?? "";
  const ready = Boolean(status?.enabled && consent);
  const run = () => (ready ? req.run("url", { consent: true, url: clean, localFindings: localFindings.slice(0, 15), qrKind }) : null);
  const d = req.result?.data;

  return (
    <AiSection status={status} title="AI izohi: bu havola nimani anglatadi? (Gemini)" testId="ai-url">
      <div>
        <p className="mb-1 text-[13px] font-semibold">Yuboriladigan tozalangan havola (so‘rov qiymatlari va login olib tashlangan)</p>
        <pre className="overflow-auto rounded-xl border border-line bg-bg p-2.5 font-mono text-[12.5px] break-all whitespace-pre-wrap" data-testid="ai-clean-url">
          {clean}
        </pre>
        {host && (
          <Button
            size="sm"
            variant="ghost"
            className="mt-1"
            onClick={() =>
              void navigator.clipboard
                .writeText(host)
                .then(() => toast("Domen nomi nusxalandi.", "info"))
                .catch(() => toast("Nusxalab bo‘lmadi.", "error"))
            }
            data-testid="ai-copy-host"
          >
            <Copy className="size-4" aria-hidden /> Domenni nusxalash: {host}
          </Button>
        )}
      </div>
      <AiConsent checked={consent} onChange={setConsent} what="Tozalangan havola va lokal belgilar" />
      <AiRunBar busy={req.busy} disabled={!ready} onRun={run} onCancel={req.cancel} label="AI izohini olish" testId="ai-url-run" />
      {req.error && <AiErrorBox code={req.error.code} message={req.error.message} onRetry={run} />}
      {d && req.result && (
        <div className="space-y-2.5" data-testid="ai-url-result" aria-live="polite">
          <AiBadge model={req.result.meta.model} />
          <p className="text-[14px]">{d.summary}</p>
          <ul className="space-y-1.5 text-[13.5px]">
            {d.points.map((p) => (
              <li key={p.label} className="rounded-xl border border-line p-2.5">
                <b>{p.label}.</b> <span className="text-muted">{p.explanation}</span>
              </li>
            ))}
          </ul>
          {d.saferSteps.length > 0 && <p className="text-[13px]"><b>Xavfsiz qadamlar:</b> {d.saferSteps.join("; ")}</p>}
          <p className="text-[13px] text-muted">
            <b>Tekshirilmadi:</b> sayt ochilmadi va internetda tekshirilmadi{d.notChecked.length ? `; ${d.notChecked.join("; ")}` : ""}.
          </p>
          <Button variant="secondary" onClick={() => setSaveOpen(true)} data-testid="ai-url-save">
            AI izohini dalilga saqlash
          </Button>
          <AiDisclaimer />
        </div>
      )}
      {saveOpen && d && req.result && (
        <SaveToCaseDialog open onClose={() => setSaveOpen(false)} result={urlToResult(d, req.result.meta.model, qrKind ? "qr" : "url")} inputSummary={`Havola (tozalangan, AI izohi): ${clean}`} scenarioSlug={scenarioSlug ?? (qrKind ? "qr-kod" : "soxta-dokon")} defaultTitle="Havola tekshiruvi (AI izohi)" />
      )}
    </AiSection>
  );
}
