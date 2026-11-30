"use client";

import { useState } from "react";
import { Camera, Copy, ExternalLink, FileDown, Link2, QrCode, RotateCcw, ScanSearch } from "lucide-react";
import type { AnalysisResult, ExternalCheck } from "@/types/domain";
import { Badge, Button, ButtonLink, Callout, Card, DemoBadge, cx } from "@/components/ui/basic";
import { FileDrop, Input } from "@/components/ui/form";
import { ConfirmDialog, useToast } from "@/components/ui/overlay";
import { FileRow } from "@/components/common/Files";
import { CheckHelp, CheckLayout, ResultView } from "@/features/checks/ResultView";
import { SaveToCaseDialog } from "@/features/checks/SaveToCaseDialog";
import { ExternalCheckCard } from "@/features/checks/ExternalCheckCard";
import { QrCamera } from "@/features/checks/QrCamera";
import { useRules, useSources } from "@/lib/db/hooks";
import { analyzeQrContent, analyzeUrl, classifyQr } from "@/lib/rules/url";
import { extractUrls } from "@/lib/scan/qr-payload";
import { applyExternal, scanReportText } from "@/lib/scan/overall";
import { MAX_URL_CHARS } from "@/lib/scan/url-normalize";
import { QrImageError, decodeQrFromFile } from "@/lib/qr/decode";
import { MAX_FILE_LABEL, validateFile } from "@/lib/security/sanitize";
import { AiUrl } from "@/features/ai/AiUrl";
import { sanitizeUrlForAi } from "@/lib/ai/redact";
import { AiScreenshot } from "@/features/ai/AiScreenshot";

type Mode = "url" | "qr" | "camera";

const MODES: { id: Mode; label: string; icon: typeof Link2 }[] = [
  { id: "url", label: "Havola", icon: Link2 },
  { id: "qr", label: "QR rasm", icon: QrCode },
  { id: "camera", label: "Kamera", icon: Camera },
];

export function UrlQrCheck({ initialMode = "url", scenarioSlug, scenarioId, split }: { initialMode?: "url" | "qr"; scenarioSlug?: string; scenarioId?: string; split?: boolean }) {
  const rules = useRules();
  const sources = useSources();
  const toast = useToast();
  const [mode, setMode] = useState<Mode>(initialMode);
  const [url, setUrl] = useState("");
  const [file, setFile] = useState<File | null>(null);
  /** Asl matn faqat xotirada (tahlil va tashqi tekshiruv uchun); ekranda va saqlashda maskalangan ko'rinish ishlatiladi. */
  const [raw, setRaw] = useState<string | null>(null);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [demo, setDemo] = useState(false);
  const [cameraOn, setCameraOn] = useState(false);
  const [copyOpen, setCopyOpen] = useState(false);
  const [saveOpen, setSaveOpen] = useState(false);
  const [pdfBusy, setPdfBusy] = useState(false);

  const tool = sources.find((s) => s.id === "src-digital-tools" && s.enabled);
  const fromQr = mode !== "url";
  const qrType = fromQr && raw !== null ? classifyQr(raw) : null;
  const scan = result?.scan;
  const isUrlResult = scan?.inputType === "url" || scan?.inputType === "qr-url";
  const display = scan && (scan.sensitive || scan.inputType === "qr-wifi") ? scan.safeDisplay : (raw ?? "");
  const extracted = raw !== null && (scan?.inputType === "qr-text" || scan?.inputType === "qr-other") ? extractUrls(raw) : [];

  function reset() {
    setUrl("");
    setFile(null);
    setRaw(null);
    setResult(null);
    setError("");
    setDemo(false);
    setCameraOn(false);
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

  function showQr(content: string) {
    setRaw(content);
    setResult(analyzeQrContent(content, rules, scenarioId));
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
      showQr(content);
    } catch (e) {
      setError(e instanceof QrImageError && e.code === "too_large" ? "Rasm o‘lchami juda katta (40 megapikseldan ortiq). Skrinshot oling yoki rasmni kichraytiring." : "Rasmni o‘qib bo‘lmadi. Boshqa rasm bilan urinib ko‘ring.");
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

  function inspectExtracted(u: string) {
    setRaw(u);
    setResult(analyzeUrl(u, rules, { scenarioId, kind: "qr", inputType: "qr-url" }));
  }

  function onExternal(e: ExternalCheck) {
    setResult((r) => (r ? applyExternal(r, e) : r));
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(display);
      toast(scan?.sensitive ? "Maxfiy qismlari yashirilgan nusxa olindi." : "Matn nusxalandi. Ochishdan oldin manzilni yana bir bor o‘qing.", "info");
    } catch {
      toast("Nusxalab bo‘lmadi. Matnni qo‘lda belgilab oling.", "error");
    }
    setCopyOpen(false);
  }

  async function downloadPdf() {
    if (!result) return;
    setPdfBusy(true);
    try {
      const { buildPdfInBrowser } = await import("@/lib/export/pdf");
      const blob = await buildPdfInBrowser({ title: "DalilBox: havola / QR tekshiruvi xulosasi", body: scanReportText(result), footer: "DalilBox · lokal tahlil · rasmiy xavfsizlik sertifikati emas" });
      const href = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = href;
      a.download = `DalilBox_Havola_tekshiruvi_${result.generatedAt.slice(0, 10)}.pdf`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(href), 10_000);
    } catch {
      toast("PDF yaratib bo‘lmadi.", "error");
    } finally {
      setPdfBusy(false);
    }
  }

  const form = (
    <Card>
      <div className="grid grid-cols-3 gap-1 rounded-xl bg-bg p-1" role="radiogroup" aria-label="Tekshiruv usuli">
        {MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            role="radio"
            aria-checked={mode === m.id}
            data-testid={`mode-${m.id}`}
            onClick={() => {
              setMode(m.id);
              reset();
            }}
            className={cx("inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg px-2 text-sm font-semibold transition-colors", mode === m.id ? "bg-surface text-primary-dark shadow-card ring-1 ring-primary" : "text-muted hover:text-ink")}
          >
            <m.icon className="size-4" aria-hidden />
            {m.label}
          </button>
        ))}
      </div>

      {mode === "url" && (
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
            maxLength={MAX_URL_CHARS}
            autoComplete="off"
            spellCheck={false}
            inputMode="url"
            helper="Havola ochilmaydi va unga so‘rov yuborilmaydi — faqat yozilishi tahlil qilinadi."
            data-testid="url-input"
          />
          <div className="flex flex-wrap gap-2">
            <Button type="submit" data-testid="url-check">
              <ScanSearch className="size-4" aria-hidden /> Tekshirish
            </Button>
            <Button variant="ghost" onClick={reset} data-testid="url-reset">
              <RotateCcw className="size-4" aria-hidden /> Tozalash
            </Button>
          </div>
        </form>
      )}

      {mode === "qr" && (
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
        </div>
      )}

      {mode === "camera" && (
        <div className="mt-4 space-y-3">
          {cameraOn ? (
            <QrCamera
              onResult={(text) => {
                setCameraOn(false);
                showQr(text);
              }}
              onClose={() => setCameraOn(false)}
            />
          ) : (
            <>
              <Button
                onClick={() => {
                  setResult(null);
                  setRaw(null);
                  setError("");
                  setCameraOn(true);
                }}
                data-testid="camera-start"
              >
                <Camera className="size-4" aria-hidden /> {raw !== null ? "Yana skanerlash" : "Kamerani yoqish"}
              </Button>
              <p className="text-[12.5px] text-muted">Brauzer kamera ruxsatini so‘raydi. Kadrlar qurilmada tahlil qilinadi; kod topilishi bilan kamera o‘chadi.</p>
            </>
          )}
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
            <Button variant="outline" onClick={downloadPdf} loading={pdfBusy} data-testid="scan-pdf">
              <FileDown className="size-4" aria-hidden /> PDF xulosa
            </Button>
            <ButtonLink href="/murojaat" variant="ghost">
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
              {fromQr ? "QR ichidagi matn" : "Kiritilgan havola"} <span className="font-normal text-muted">(oddiy matn, bosilmaydi)</span>
            </p>
            {qrType && (
              <Badge tone="primary" className="shrink-0">
                <span data-testid="qr-type">{qrType.label}</span>
              </Badge>
            )}
          </div>
          <pre className="mt-2 max-h-32 overflow-auto rounded-xl border border-line bg-bg p-2.5 font-mono text-[12.5px] break-all whitespace-pre-wrap" data-testid="raw-content">
            {display}
          </pre>
          {scan && (scan.sensitive || scan.inputType === "qr-wifi") && (
            <p className="mt-1 text-[12px] text-muted" data-testid="masked-note">
              Maxfiy qismlar (token, parol, kod) «•••» bilan yashirildi — ular saqlanmaydi va AI’ga yuborilmaydi.
            </p>
          )}
          {scan?.hostUnicode && scan.host && scan.hostUnicode !== scan.host && (
            <p className="mt-1 text-[12.5px]" data-testid="idn-note">
              Ko‘rinishi: <b>{scan.hostUnicode}</b> · haqiqiy yozilishi: <code className="font-mono">{scan.host}</code>
            </p>
          )}
          <Button variant="ghost" size="sm" className="mt-1" onClick={() => setCopyOpen(true)} data-testid="copy-raw">
            <Copy className="size-4" aria-hidden /> Matnni nusxalash
          </Button>
          {extracted.length > 0 && (
            <div className="mt-2 rounded-xl border border-line p-2.5" data-testid="extracted-urls">
              <p className="text-[13px] font-semibold">Matn ichidagi havolalar ({extracted.length}) — ochilmaydi</p>
              <ul className="mt-1.5 space-y-1.5">
                {extracted.map((u, i) => (
                  <li key={u} className="flex items-center gap-2">
                    <code className="min-w-0 flex-1 truncate font-mono text-[12px]">{scan?.extractedUrls?.[i] ?? u}</code>
                    <Button size="sm" variant="outline" onClick={() => inspectExtracted(u)} data-testid={`extracted-check-${i}`}>
                      Tekshirish
                    </Button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </ResultView>
    ) : split ? (
      <CheckHelp
        title="Havola va QR tekshiruvi"
        checks={["Domen, IP, «@», ko‘rinmas belgilar, boshqa alifbo harflari, ichma-ich havola", "Xavfli sxemalar (javascript:, data:, file:)", "QR turi: havola, telefon, Wi-Fi (parol yashiriladi), matn"]}
        notChecked={["Saytni ochmaydi va unga so‘rov yubormaydi", "Tashqi bazada faqat roziligingiz bilan tekshiradi", "Sahifa kodi va zararli dastur turini aniqlamaydi"]}
      />
    ) : null;

  return (
    <>
      <CheckLayout
        split={split}
        form={
          <>
            {form}
            {result && raw !== null && isUrlResult && (
              <>
                <ExternalCheckCard key={`ext-${raw}`} result={result} raw={raw} onDone={onExternal} />
                <AiUrl key={raw} raw={raw} result={result} qrKind={fromQr ? qrType?.label : undefined} scenarioSlug={scenarioSlug} />
                <AiScreenshot urlContext={sanitizeUrlForAi(raw)} />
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
        text={scan?.sensitive ? "Maxfiy qismlari yashirilgan nusxa olinadi. Asl havolani boshqalarga yubormang." : "Bu manzil tekshirilmagan bo‘lishi mumkin. Uni brauzerga qo‘yishdan oldin sayt nomini diqqat bilan o‘qing va shubha bo‘lsa ochmang."}
      />
      {saveOpen && result && (
        <SaveToCaseDialog
          open
          onClose={() => setSaveOpen(false)}
          result={result}
          inputSummary={`${fromQr ? "QR ichidagi matn" : "Havola"}: ${(scan?.safeDisplay ?? "").slice(0, 400)}`}
          file={mode === "qr" ? file : null}
          scenarioSlug={scenarioSlug ?? (fromQr ? "qr-kod" : "soxta-dokon")}
          defaultTitle={fromQr ? "QR-kod tekshiruvi" : "Havola tekshiruvi"}
          isDemo={demo}
        />
      )}
    </>
  );
}
