"use client";

import { useState } from "react";
import { Copy, ExternalLink, Link2, QrCode, RotateCcw } from "lucide-react";
import type { AnalysisResult } from "@/types/domain";
import { Badge, Button, ButtonLink, Callout, Card, DemoBadge, cx } from "@/components/ui/basic";
import { FileDrop, Input } from "@/components/ui/form";
import { ConfirmDialog, useToast } from "@/components/ui/overlay";
import { FileRow } from "@/components/common/Files";
import { CheckHelp, CheckLayout, ResultView } from "@/features/checks/ResultView";
import { SaveToCaseDialog } from "@/features/checks/SaveToCaseDialog";
import { useRules, useSources } from "@/lib/db/hooks";
import { analyzeQrContent, analyzeUrl, classifyQr } from "@/lib/rules/url";
import { decodeQrFromFile } from "@/lib/qr/decode";
import { MAX_FILE_LABEL, validateFile } from "@/lib/security/sanitize";
import { AiUrl } from "@/features/ai/AiUrl";
import { AiScreenshot } from "@/features/ai/AiScreenshot";

type Mode = "url" | "qr";

export function UrlQrCheck({ initialMode = "url", scenarioSlug, scenarioId, split }: { initialMode?: Mode; scenarioSlug?: string; scenarioId?: string; split?: boolean }) {
  const rules = useRules();
  const sources = useSources();
  const toast = useToast();
  const [mode, setMode] = useState<Mode>(initialMode);
  const [url, setUrl] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [raw, setRaw] = useState<string | null>(null);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [demo, setDemo] = useState(false);
  const [copyOpen, setCopyOpen] = useState(false);
  const [saveOpen, setSaveOpen] = useState(false);

  const tool = sources.find((s) => s.id === "src-digital-tools" && s.enabled);
  const qrType = mode === "qr" && raw !== null ? classifyQr(raw) : null;

  function reset() {
    setUrl("");
    setFile(null);
    setRaw(null);
    setResult(null);
    setError("");
    setDemo(false);
  }

  function checkUrl() {
    setError("");
    if (!url.trim()) {
      setResult(null);
      setError("Havolani kiriting.");
      return;
    }
    setRaw(url.trim());
    setResult(analyzeUrl(url, rules, { scenarioId }));
  }

  async function onQr(files: File[], isDemo = false) {
    const f = files[0];
    setError("");
    setResult(null);
    setRaw(null);
    setDemo(isDemo);
    const invalid = await validateFile(f);
    if (invalid) return setError(invalid);
    if (f.type === "application/pdf") return setError("QR uchun rasm (PNG, JPG yoki WebP) yuklang.");
    setFile(f);
    setBusy(true);
    try {
      const content = await decodeQrFromFile(f);
      if (content === null) {
        setError("Rasmdan QR-kod o‘qilmadi. Rasm aniq va QR to‘liq ko‘ringaniga ishonch hosil qiling.");
        return;
      }
      setRaw(content);
      setResult(analyzeQrContent(content, rules, scenarioId));
    } catch {
      setError("Rasmni o‘qib bo‘lmadi. Boshqa rasm bilan urinib ko‘ring.");
    } finally {
      setBusy(false);
    }
  }

  async function loadDemoQr() {
    try {
      const res = await fetch("/demo/namuna-qr.png");
      const blob = await res.blob();
      await onQr([new File([blob], "namuna-qr.png", { type: "image/png" })], true);
    } catch {
      setError("Namuna QR yuklanmadi.");
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(raw ?? "");
      toast("Matn nusxalandi. Ochishdan oldin manzilni yana bir bor o‘qing.", "info");
    } catch {
      toast("Nusxalab bo‘lmadi. Matnni qo‘lda belgilab oling.", "error");
    }
    setCopyOpen(false);
  }

  const form = (
    <Card>
      <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Tekshiruv usuli">
        {(["url", "qr"] as const).map((m) => (
          <button
            key={m}
            type="button"
            role="radio"
            aria-checked={mode === m}
            data-testid={`mode-${m}`}
            onClick={() => {
              setMode(m);
              reset();
            }}
            className={cx("inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border px-3 text-sm font-semibold transition-colors", mode === m ? "border-primary bg-tint text-primary-dark ring-1 ring-primary" : "border-line bg-surface hover:border-primary-soft")}
          >
            {m === "url" ? <Link2 className="size-4" aria-hidden /> : <QrCode className="size-4" aria-hidden />}
            {m === "url" ? "Havola yozish" : "QR rasm yuklash"}
          </button>
        ))}
      </div>

      {mode === "url" ? (
        <form
          className="mt-4 space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            checkUrl();
          }}
        >
          <Input
            label="Havola"
            placeholder="https://..."
            value={url}
            onChange={(e) => {
              setUrl(e.target.value);
              setResult(null);
            }}
            maxLength={2000}
            autoComplete="off"
            spellCheck={false}
            helper="Havola ochilmaydi va unga so‘rov yuborilmaydi — faqat yozilishi tahlil qilinadi."
            data-testid="url-input"
          />
          <div className="flex flex-wrap gap-2">
            <Button type="submit" data-testid="url-check">
              Tahlil qilish
            </Button>
            <Button variant="outline" onClick={reset} data-testid="url-reset">
              <RotateCcw className="size-4" aria-hidden /> Tozalash
            </Button>
          </div>
        </form>
      ) : (
        <div className="mt-4 space-y-3">
          {file ? (
            <FileRow
              blob={file}
              name={file.name}
              mime={file.type}
              bytes={file.size}
              testId="qr-file-row"
              meta={qrType && <Badge tone="primary" className="mt-1">QR turi: {qrType.label}</Badge>}
              actions={
                <button type="button" onClick={reset} className="inline-flex min-h-9 items-center gap-1 rounded-lg px-2 text-xs font-semibold text-primary hover:bg-tint" data-testid="qr-other">
                  <RotateCcw className="size-3.5" aria-hidden /> Boshqa rasm
                </button>
              }
            />
          ) : (
            <FileDrop label="QR-kod rasmini tanlang yoki shu yerga tashlang" hint={`PNG, JPG yoki WebP · eng ko‘pi ${MAX_FILE_LABEL} · rasm faqat brauzerda o‘qiladi`} accept="image/png,image/jpeg,image/webp" onFiles={(f) => onQr(f)} testId="qr-file" />
          )}
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="ghost" size="sm" onClick={loadDemoQr} data-testid="qr-demo">
              Namuna QR bilan sinash
            </Button>
            {demo && <DemoBadge />}
            {busy && (
              <span className="text-sm text-muted" role="status">
                O‘qilmoqda…
              </span>
            )}
          </div>
          <p className="text-[12.5px] text-muted">QR rasmining chiroyli yoki rasmiy ko‘rinishi uning xavfsizligini isbotlamaydi. Muhimi — ichidagi matn.</p>
        </div>
      )}
      {error && (
        <Callout tone="danger" role="alert" className="mt-3">
          <span data-testid="urlqr-error">{error}</span>
        </Callout>
      )}
    </Card>
  );

  const side =
    result && raw !== null ? (
      <ResultView
        result={result}
        sources={sources}
        focusOnMount
        actions={
          <>
            <Button onClick={() => setSaveOpen(true)} data-testid="add-to-case">
              Dalilga qo‘shish
            </Button>
            <ButtonLink href="/murojaat" variant="outline">
              Murojaat tayyorlash
            </ButtonLink>
            {tool && (
              <a href={tool.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-1.5 px-2 text-sm font-semibold text-primary hover:underline">
                Davlat tekshiruv vositalari ({tool.status === "reviewed" ? "ko‘rib chiqilgan manba" : "manba tekshirilsin"}) <ExternalLink className="size-4" aria-hidden />
              </a>
            )}
          </>
        }
      >
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-semibold">
              {mode === "qr" ? "QR ichidagi matn" : "Kiritilgan havola"} <span className="font-normal text-muted">(oddiy matn, bosilmaydi)</span>
            </p>
            {qrType && (
              <Badge tone="primary" className="shrink-0">
                <span data-testid="qr-type">{qrType.label}</span>
              </Badge>
            )}
          </div>
          <pre className="mt-2 max-h-32 overflow-auto rounded-xl border border-line bg-bg p-2.5 font-mono text-[12.5px] break-all whitespace-pre-wrap" data-testid="raw-content">
            {raw}
          </pre>
          <Button variant="outline" size="sm" className="mt-2" onClick={() => setCopyOpen(true)} data-testid="copy-raw">
            <Copy className="size-4" aria-hidden /> Matnni nusxalash
          </Button>
        </div>
      </ResultView>
    ) : split ? (
      <CheckHelp
        title="Havola va QR tekshiruvi"
        checks={["Domen, IP-manzil, «@» belgisi, qisqartirgich va g‘alati belgilar", "Xavfli sxemalar (javascript:, data:, file:)", "QR ichidagi matn turi: havola, telefon, Wi-Fi, matn"]}
        notChecked={["Saytni ochmaydi va unga so‘rov yubormaydi", "Sayt obro‘sini tashqi bazadan tekshirmaydi"]}
      />
    ) : null;

  return (
    <>
      <CheckLayout
        split={split}
        form={
          <>
            {form}
            {result && raw !== null && (mode === "url" || qrType?.kind === "url") && (
              <>
                <AiUrl key={raw} raw={raw} localFindings={result.findings.map((f) => f.title)} qrKind={mode === "qr" ? qrType?.label : undefined} scenarioSlug={scenarioSlug} />
                <AiScreenshot urlContext={raw} />
              </>
            )}
          </>
        }
        side={side}
      />
      <ConfirmDialog
        open={copyOpen}
        onClose={() => setCopyOpen(false)}
        onConfirm={copy}
        title="Matnni nusxalaysizmi?"
        confirmLabel="Nusxalash"
        text="Bu manzil tekshirilmagan bo‘lishi mumkin. Uni brauzerga qo‘yishdan oldin sayt nomini diqqat bilan o‘qing va shubha bo‘lsa ochmang."
      />
      {saveOpen && result && (
        <SaveToCaseDialog
          open
          onClose={() => setSaveOpen(false)}
          result={result}
          inputSummary={`${mode === "qr" ? "QR ichidagi matn" : "Havola"}: ${(raw ?? "").slice(0, 400)}`}
          file={mode === "qr" ? file : null}
          scenarioSlug={scenarioSlug ?? (mode === "qr" ? "qr-kod" : "soxta-dokon")}
          defaultTitle={mode === "qr" ? "QR-kod tekshiruvi" : "Havola tekshiruvi"}
          isDemo={demo}
        />
      )}
    </>
  );
}
