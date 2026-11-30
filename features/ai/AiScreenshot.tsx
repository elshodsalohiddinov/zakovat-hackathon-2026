"use client";

import { useState } from "react";
import { ImageIcon, ShieldCheck } from "lucide-react";
import { Badge, Callout } from "@/components/ui/basic";
import { useObjectUrl } from "@/components/common/Files";
import { FileDrop } from "@/components/ui/form";
import { AiBadge, AiConsent, AiDisclaimer, AiErrorBox, AiRunBar, AiSection } from "@/features/ai/AiParts";
import { ImageRedactor } from "@/features/ai/ImageRedactor";
import { blobToBase64, useAiRequest, useAiStatus } from "@/features/ai/client";
import type { ScreenshotAnalysis } from "@/lib/ai/schemas";
import { validateFile } from "@/lib/security/sanitize";

const TONE = { info: "neutral", caution: "warning", high: "danger" } as const;
const LABEL = { info: "Ma’lumot", caution: "Ehtiyot", high: "Yuqori xavf" } as const;

export function AiScreenshot({ urlContext }: { urlContext?: string }) {
  const status = useAiStatus();
  const req = useAiRequest<ScreenshotAnalysis>();
  const [file, setFile] = useState<File | null>(null);
  const [masked, setMasked] = useState<{ blob: Blob; masks: number; width: number; height: number } | null>(null);
  const [noSecrets, setNoSecrets] = useState(false);
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState("");
  const preview = useObjectUrl(masked?.blob);
  const ready = Boolean(status?.enabled && masked && consent && (masked.masks > 0 || noSecrets));

  async function choose(files: File[]) {
    const next = files[0];
    setError("");
    req.reset();
    setMasked(null);
    setNoSecrets(false);
    const invalid = await validateFile(next);
    if (invalid) return setError(invalid);
    if (!["image/png", "image/jpeg", "image/webp"].includes(next.type)) return setError("Screenshot PNG, JPG yoki WebP rasm bo‘lishi kerak.");
    setFile(next);
  }

  async function run() {
    if (!masked || !ready) return;
    await req.run("screenshot", {
      consent: true,
      imageBase64: await blobToBase64(masked.blob),
      mime: "image/jpeg",
      redacted: masked.masks > 0,
      urlContext,
    });
  }

  const data = req.result?.data;
  return (
    <AiSection status={status} title="AI bilan sayt screenshotini tekshirish (Gemini)" testId="ai-screenshot">
      {!file ? (
        <>
          <p className="text-[13px] text-muted">Saytni o‘zingiz ochgan bo‘lsangiz, screenshot yuklang. DalilBox saytni o‘zi ochmaydi.</p>
          <FileDrop label="Screenshot yuklash" hint="PNG, JPG yoki WebP · faqat AI tugmasi bosilganda yuboriladi" accept="image/png,image/jpeg,image/webp" onFiles={choose} testId="ai-screenshot-file" />
        </>
      ) : (
        <>
          <div className="flex items-center justify-between gap-3 rounded-xl border border-line bg-bg/50 p-3">
            <span className="min-w-0 truncate text-sm font-semibold"><ImageIcon className="mr-2 inline size-4" aria-hidden />{file.name}</span>
            <button type="button" className="shrink-0 text-sm font-semibold text-primary hover:underline" onClick={() => { setFile(null); setMasked(null); req.reset(); }}>Almashtirish</button>
          </div>
          <ImageRedactor file={file} onChange={setMasked} />
          {masked && preview && (
            <div className="flex items-center gap-3 rounded-xl border border-line p-2">
              {/* eslint-disable-next-line @next/next/no-img-element -- lokal blob preview */}
              <img src={preview} alt="AI’ga yuboriladigan screenshot nusxasi" className="h-20 w-auto max-w-[120px] rounded-lg object-contain" />
              <p className="text-xs text-muted"><b className="text-ink">Yuboriladigan nusxa:</b> {masked.width}×{masked.height}, {Math.round(masked.blob.size / 1024)} KB · metama’lumotsiz JPEG · {masked.masks} ta joy yopilgan</p>
            </div>
          )}
          {masked && masked.masks === 0 && (
            <label className="flex items-start gap-2 text-[13px]"><input type="checkbox" checked={noSecrets} onChange={(e) => setNoSecrets(e.target.checked)} className="mt-0.5 size-5 shrink-0" data-testid="ai-screenshot-no-secrets" /><span>Screenshotda ism, telefon, karta, parol, xabar yoki boshqa maxfiy ma’lumot yo‘qligini tasdiqlayman.</span></label>
          )}
          <AiConsent checked={consent} onChange={setConsent} what="Yuqoridagi maskalangan screenshot" />
          <AiRunBar busy={req.busy} disabled={!ready} onRun={run} onCancel={req.cancel} label="Screenshotni AI bilan tekshirish" testId="ai-screenshot-run" />
        </>
      )}
      {error && <Callout tone="danger" role="alert">{error}</Callout>}
      {req.error && <AiErrorBox code={req.error.code} message={req.error.message} onRetry={run} />}
      {data && (
        <div className="space-y-3" data-testid="ai-screenshot-result" aria-live="polite">
          <AiBadge model={req.result?.meta.model} />
          <p className="text-sm">{data.summary}</p>
          {data.observedSignals.length > 0 && <ul className="space-y-2">{data.observedSignals.map((signal, index) => <li key={`${signal.label}-${index}`} className="rounded-xl border border-line p-3 text-[13.5px]"><p className="flex items-start justify-between gap-2 font-semibold">{signal.label}<Badge tone={TONE[signal.severity]}>{LABEL[signal.severity]}</Badge></p><p className="mt-1 rounded-lg bg-bg px-2 py-1 font-mono text-xs">{signal.evidence}</p><p className="mt-1 text-muted">{signal.explanation}</p></li>)}</ul>}
          {data.saferActions.length > 0 && <ul className="space-y-1 text-[13px]">{data.saferActions.map((action) => <li key={action} className="flex gap-1.5"><ShieldCheck className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />{action}</li>)}</ul>}
          {data.unknowns.length > 0 && <p className="text-[13px] text-muted"><b>Screenshotdan aniqlanmaydi:</b> {data.unknowns.join("; ")}</p>}
          <AiDisclaimer />
          <p className="text-xs text-muted">Screenshot ko‘rinishini tahlil qilish saytning haqiqiy egasi, zararli kodi yoki obro‘sini tasdiqlamaydi.</p>
        </div>
      )}
    </AiSection>
  );
}
