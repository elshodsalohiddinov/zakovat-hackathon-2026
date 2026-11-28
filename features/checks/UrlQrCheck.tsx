"use client";

import { useState } from "react";
import { Copy, ExternalLink, Link2, QrCode, RotateCcw } from "lucide-react";
import type { AnalysisResult } from "@/types/domain";
import { Button, Callout, Card, DemoBadge } from "@/components/ui/basic";
import { FileDrop, Input } from "@/components/ui/form";
import { ConfirmDialog, useToast } from "@/components/ui/overlay";
import { FilePreview } from "@/components/common/FilePreview";
import { ResultView } from "@/features/checks/ResultView";
import { SaveToCaseDialog } from "@/features/checks/SaveToCaseDialog";
import { useRules, useSources } from "@/lib/db/hooks";
import { analyzeQrContent, analyzeUrl } from "@/lib/rules/url";
import { decodeQrFromFile } from "@/lib/qr/decode";
import { validateFile } from "@/lib/security/sanitize";

type Mode = "url" | "qr";

export function UrlQrCheck({ initialMode = "url", scenarioSlug, scenarioId }: { initialMode?: Mode; scenarioSlug?: string; scenarioId?: string }) {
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

  return (
    <div className="space-y-5">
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
              className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border px-3 text-sm font-semibold transition-colors ${mode === m ? "border-primary bg-tint text-primary-dark" : "border-line bg-surface hover:border-primary-soft"}`}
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
              <Button variant="outline" onClick={reset}>
                <RotateCcw className="size-4" aria-hidden /> Tozalash
              </Button>
            </div>
          </form>
        ) : (
          <div className="mt-4 space-y-3">
            {file ? <FilePreview blob={file} name={file.name} mime={file.type} bytes={file.size} /> : <FileDrop label="QR-kod rasmini tanlang yoki shu yerga tashlang" hint="PNG, JPG yoki WebP · rasm faqat brauzeringizda o‘qiladi" accept="image/png,image/jpeg,image/webp" onFiles={(f) => onQr(f)} testId="qr-file" />}
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="ghost" size="sm" onClick={loadDemoQr} data-testid="qr-demo">
                Namuna QR bilan sinash
              </Button>
              {file && (
                <Button variant="outline" size="sm" onClick={reset}>
                  <RotateCcw className="size-4" aria-hidden /> Boshqa rasm
                </Button>
              )}
              {demo && <DemoBadge />}
              {busy && <span className="text-sm text-muted">O‘qilmoqda…</span>}
            </div>
            <p className="text-[13px] text-muted">QR rasmining chiroyli yoki rasmiy ko‘rinishi uning xavfsizligini isbotlamaydi. Muhimi — ichidagi manzil.</p>
          </div>
        )}
        {error && (
          <Callout tone="danger" role="alert" className="mt-3">
            <span data-testid="urlqr-error">{error}</span>
          </Callout>
        )}
      </Card>

      {result && raw !== null && (
        <div className="space-y-3" aria-live="polite">
          <Card>
            <p className="text-sm font-semibold">{mode === "qr" ? "QR ichidan o‘qilgan matn" : "Kiritilgan havola"} (oddiy matn, bosilmaydi)</p>
            <pre className="mt-2 max-h-40 overflow-auto rounded-xl border border-line bg-bg p-3 font-mono text-[13px] break-all whitespace-pre-wrap" data-testid="raw-content">
              {raw}
            </pre>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button variant="outline" size="sm" onClick={() => setCopyOpen(true)} data-testid="copy-raw">
                <Copy className="size-4" aria-hidden /> Matnni nusxalash
              </Button>
            </div>
          </Card>
          <ResultView result={result} sources={sources} />
          <div className="flex flex-wrap items-center gap-2">
            <Button onClick={() => setSaveOpen(true)} data-testid="add-to-case">
              Dalilga qo‘shish
            </Button>
            {tool && (
              <a href={tool.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-1.5 px-2 text-sm font-semibold text-primary hover:underline">
                Davlat tekshiruv vositalari haqida ({tool.status === "reviewed" ? "ko‘rib chiqilgan manba" : "manba tekshirilsin"}) <ExternalLink className="size-4" aria-hidden />
              </a>
            )}
          </div>
        </div>
      )}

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
          defaultTitle={demo ? "NAMUNA: QR tekshiruvi" : mode === "qr" ? "QR-kod tekshiruvi" : "Havola tekshiruvi"}
          isDemo={demo}
        />
      )}
    </div>
  );
}
