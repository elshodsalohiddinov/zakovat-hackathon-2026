"use client";

import { useState } from "react";
import { CircleAlert, Wand2 } from "lucide-react";
import { Button } from "@/components/ui/basic";
import type { ReceiptExtraction } from "@/lib/ai/schemas";
import { formatAmount } from "@/lib/receipt/compare";
import { AiBadge, AiConsent, AiDisclaimer, AiErrorBox, AiRunBar, AiSection } from "@/features/ai/AiParts";
import { ImageRedactor } from "@/features/ai/ImageRedactor";
import { blobToBase64, useAiRequest, useAiStatus } from "@/features/ai/client";
import { useObjectUrl } from "@/components/common/Files";
import { isImageMime } from "@/lib/image/thumb";

export interface ReceiptApply {
  amount?: string;
  dateTime?: string;
  txId?: string;
  recipient?: string;
  sender?: string;
}

/** "20.11.2026 14:05", "2026-11-20 14:05:33" → "2026-11-20T14:05" (datetime-local). Bo'lmasa "". */
export function toLocalDateTime(raw: string | null): string {
  if (!raw) return "";
  const s = raw.trim();
  let m = s.match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{1,2}):(\d{2})/);
  if (m) return `${m[1]}-${m[2]}-${m[3]}T${m[4].padStart(2, "0")}:${m[5]}`;
  m = s.match(/^(\d{1,2})[./](\d{1,2})[./](\d{4})[ ,T]+(\d{1,2}):(\d{2})/);
  if (m) return `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}T${m[4].padStart(2, "0")}:${m[5]}`;
  return "";
}

export function AiReceipt({ file, onApply }: { file: File | null; onApply: (v: ReceiptApply) => void }) {
  const status = useAiStatus();
  const req = useAiRequest<ReceiptExtraction>();
  const [masked, setMasked] = useState<{ blob: Blob; masks: number; width: number; height: number } | null>(null);
  const [noSecrets, setNoSecrets] = useState(false);
  const [consent, setConsent] = useState(false);
  const preview = useObjectUrl(masked?.blob);
  const image = file && isImageMime(file.type);
  const ready = Boolean(status?.enabled && image && masked && consent && (masked.masks > 0 || noSecrets));

  async function run() {
    if (!masked || !ready) return;
    await req.run("receipt", { consent: true, mime: "image/jpeg", imageBase64: await blobToBase64(masked.blob), redacted: masked.masks > 0 });
  }

  const d = req.result?.data;
  const rows: [string, string | null, string][] = d
    ? [
        ["Summa", d.amount !== null ? `${formatAmount(d.amount)} ${d.currency ?? ""}`.trim() : null, "amount"],
        ["Sana va vaqt", d.paymentDateTime ? d.paymentDateTime.replace("T", " ") : null, "paymentDateTime"],
        ["Tranzaksiya ID", d.transactionId, "transactionId"],
        ["Yuboruvchi", d.senderName, "senderName"],
        ["Qabul qiluvchi", d.recipientName, "recipientName"],
        ["Xizmat", d.payerService, "payerService"],
        ["Chekdagi holat yozuvi", d.visibleStatus, "visibleStatus"],
      ]
    : [];

  return (
    <AiSection status={status} title="AI bilan chekni o‘qish (Gemini)" testId="ai-receipt">
      {!image ? (
        <p className="text-[13px] text-muted">Avval chek rasmini (PNG, JPG yoki WebP) tanlang. PDF AI’ga yuborilmaydi.</p>
      ) : (
        <>
          <ImageRedactor file={file} onChange={setMasked} />
          {masked && preview && (
            <div className="flex items-center gap-3 rounded-xl border border-line p-2">
              {/* eslint-disable-next-line @next/next/no-img-element -- lokal blob, serverga yuborilmaydi */}
              <img src={preview} alt="AI’ga yuboriladigan nusxa" className="h-20 w-auto max-w-[120px] rounded-lg object-contain" data-testid="ai-receipt-preview" />
              <p className="text-xs text-muted">
                <b className="text-ink">Yuboriladigan nusxa:</b> {masked.width}×{masked.height}, {Math.round(masked.blob.size / 1024)} KB, metama’lumotsiz JPEG · {masked.masks} ta joy yopilgan
              </p>
            </div>
          )}
          {masked && masked.masks === 0 && (
            <label className="flex items-start gap-2 text-[13px]">
              <input type="checkbox" checked={noSecrets} onChange={(e) => setNoSecrets(e.target.checked)} className="mt-0.5 size-5 shrink-0" data-testid="ai-no-secrets" />
              <span>Hech joy yopilmadi: rasmda karta, telefon, ism yoki boshqa maxfiy ma’lumot yo‘q (yoki bu NAMUNA chek).</span>
            </label>
          )}
          <AiConsent checked={consent} onChange={setConsent} what="Yuqoridagi chek nusxasi" />
          <AiRunBar busy={req.busy} disabled={!ready} onRun={run} onCancel={req.cancel} label="AI bilan o‘qish" testId="ai-receipt-run" />
        </>
      )}
      {req.error && <AiErrorBox code={req.error.code} message={req.error.message} onRetry={run} />}
      {d && (
        <div className="space-y-2.5" data-testid="ai-receipt-result" aria-live="polite">
          <div className="flex flex-wrap items-center gap-2">
            <AiBadge model={req.result?.meta.model} />
            {!d.isReceipt && <span className="text-xs font-semibold text-warning">Rasm chekka o‘xshamadi</span>}
          </div>
          <dl className="divide-y divide-line rounded-xl border border-line text-[13px]">
            {rows.map(([label, value, key]) => (
              <div key={key} className="grid grid-cols-[130px_1fr] gap-2 px-3 py-1.5">
                <dt className="text-muted">{label}</dt>
                <dd className="font-medium break-words" data-testid={`ai-field-${key}`}>
                  {value ?? <span className="text-muted">o‘qilmadi</span>}
                  {d.uncertainFields.includes(key) && <span className="ml-1.5 text-xs font-semibold text-warning">ishonchsiz</span>}
                </dd>
              </div>
            ))}
          </dl>
          {[...d.warnings, ...(req.result?.notices ?? [])].length > 0 && (
            <ul className="space-y-1 text-[13px]">
              {[...d.warnings, ...(req.result?.notices ?? [])].map((w) => (
                <li key={w} className="flex gap-1.5">
                  <CircleAlert className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden /> {w}
                </li>
              ))}
            </ul>
          )}
          <Button
            variant="secondary"
            onClick={() =>
              onApply({
                amount: d.amount !== null ? String(d.amount) : undefined,
                dateTime: toLocalDateTime(d.paymentDateTime) || undefined,
                txId: d.transactionId ?? undefined,
                recipient: d.recipientName ?? undefined,
                sender: d.senderName ?? undefined,
              })
            }
            data-testid="ai-receipt-apply"
          >
            <Wand2 className="size-4" aria-hidden /> Maydonlarga qo‘yish (keyin tekshiring)
          </Button>
          <AiDisclaimer />
          <p className="text-[12px] text-muted">Rasmdan o‘qish to‘lov bo‘lganini isbotlamaydi. Pul tushganini faqat o‘z bank ilovangizda tekshiring.</p>
        </div>
      )}
    </AiSection>
  );
}
