"use client";

import { useMemo, useState } from "react";
import { CircleAlert } from "lucide-react";
import type { Attachment, CaseRecord, ComplaintType } from "@/types/domain";
import type { DraftOutput } from "@/lib/ai/schemas";
import { fillPlaceholders, redactText, withPlaceholders } from "@/lib/ai/redact";
import { fmtDate, todayIsoDate } from "@/lib/format";
import { formatAmount } from "@/lib/receipt/compare";
import { AiBadge, AiConsent, AiDisclaimer, AiErrorBox, AiRunBar, AiSection } from "@/features/ai/AiParts";
import { useAiRequest, useAiStatus } from "@/features/ai/client";

interface Props {
  record: CaseRecord;
  attachments: Attachment[];
  type: ComplaintType;
  recipient: string;
  senderName: string;
  senderContact: string;
  senderRegion: string;
  requestText: string;
  onDraft: (text: string) => void;
}

/** Shaxsiy ma'lumotlar AI'ga ketmaydi: o'rinbosar bilan yuboriladi va javob kelgach shu yerda qaytariladi. */
export function AiDraft({ record, attachments, type, recipient, senderName, senderContact, senderRegion, requestText, onDraft }: Props) {
  const status = useAiStatus();
  const req = useAiRequest<DraftOutput>();
  const [consent, setConsent] = useState(false);
  const [note, setNote] = useState(false);
  const [leftover, setLeftover] = useState<string[]>([]);
  const values = useMemo(
    () => ({ "[ISM]": senderName, "[ALOQA]": senderContact, "[HUDUD]": senderRegion, "[QABUL_QILUVCHI]": recipient, "[SOTUVCHI]": record.sellerName ?? "", "[SOTUVCHI_ALOQA]": record.sellerContact ?? "", "[SANA]": fmtDate(todayIsoDate()) }),
    [senderName, senderContact, senderRegion, recipient, record.sellerName, record.sellerContact],
  );
  const payload = useMemo(() => {
    const hide = (s: string) => redactText(withPlaceholders(s, values)).text;
    const events = [...record.events].sort((a, b) => a.date.localeCompare(b.date));
    return {
      type,
      recipientKind: "[QABUL_QILUVCHI]",
      facts: hide(`${record.title}. ${record.description}`).slice(0, 12000),
      timeline: hide(events.map((e) => `${fmtDate(e.date)} — ${e.title}${e.description ? `. ${e.description}` : ""}`).join("\n")).slice(0, 4000),
      amount: record.amount !== undefined ? `${formatAmount(record.amount)} UZS` : "",
      evidence: attachments.map((a, i) => `${i + 1}. ${a.mimeType === "application/pdf" ? "PDF hujjat" : "rasm"}${a.fileDate ? ` (${fmtDate(a.fileDate)})` : ""}`).join("\n").slice(0, 2000),
      request: hide(requestText).slice(0, 3000),
    };
  }, [record, attachments, type, requestText, values]);
  const ready = Boolean(status?.enabled && consent && requestText.trim().length >= 5);
  const run = () => (ready ? req.run("draft", { consent: true, ...payload }) : null);
  const d = req.result?.data;

  return (
    <AiSection status={status} title="AI bilan qoralama tuzish (Gemini)" testId="ai-draft">
      <div>
        <p className="mb-1 text-[13px] font-semibold">Yuboriladigan ma’lumot (ism, aloqa, hudud, qabul qiluvchi va sotuvchi o‘rnida o‘rinbosarlar)</p>
        <pre className="max-h-36 overflow-auto rounded-xl border border-line bg-bg p-2.5 font-mono text-[12px] break-words whitespace-pre-wrap" data-testid="ai-draft-payload">
          {`Voqea: ${payload.facts}\nSanalar:\n${payload.timeline || "-"}\nSumma: ${payload.amount || "-"}\nIlovalar:\n${payload.evidence || "-"}\nTalab: ${payload.request}`}
        </pre>
        <p className="mt-1 text-xs text-muted">Fayl nomlari va rasmlar yuborilmaydi — faqat ilova turi va sanasi.</p>
      </div>
      <AiConsent checked={consent} onChange={setConsent} what="Yuqoridagi o‘rinbosarli faktlar" />
      {requestText.trim().length < 5 && <p className="text-xs text-warning">Avval «Kimga va kimdan» bosqichida talabingizni yozing.</p>}
      <AiRunBar busy={req.busy} disabled={!ready} onRun={run} onCancel={req.cancel} label="AI qoralamasini olish" testId="ai-draft-run" />
      {req.error && <AiErrorBox code={req.error.code} message={req.error.message} onRetry={run} />}
      {d && req.result && (
        <div className="space-y-2.5" data-testid="ai-draft-result" aria-live="polite">
          <AiBadge model={req.result.meta.model} />
          {[...(req.result.notices ?? []), ...d.ambiguities.map((a) => `Aniqlashtiring: ${a}`)].map((n) => (
            <p key={n} className="flex gap-1.5 text-[13px]">
              <CircleAlert className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden /> {n}
            </p>
          ))}
          <pre className="max-h-48 overflow-auto rounded-xl border border-line bg-bg p-2.5 text-[12.5px] break-words whitespace-pre-wrap">{d.draft}</pre>
          <label className="flex items-center gap-2 text-[13px]">
            <input type="checkbox" checked={note} onChange={(e) => setNote(e.target.checked)} className="size-5" data-testid="ai-draft-note" />
            Oxiriga «Qoralama AI yordamida tayyorlandi va men tekshirdim» qaydini qo‘shish
          </label>
          <button
            type="button"
            className="inline-flex min-h-11 items-center rounded-xl bg-primary px-4 text-sm font-semibold text-white hover:bg-primary-hover"
            onClick={() => {
              const text = `${fillPlaceholders(d.draft, values)}${note ? "\n\n(Qoralama AI yordamida tayyorlandi va muallif tomonidan tekshirildi.)" : ""}`;
              setLeftover([...new Set(text.match(/\[[A-Z_]{2,30}\]/g) ?? [])]);
              onDraft(text);
            }}
            data-testid="ai-draft-apply"
          >
            Muharrirga qo‘yish (keyin tahrirlang)
          </button>
          {leftover.length > 0 && (
            <p className="text-[13px] font-semibold text-warning" role="status" data-testid="ai-draft-leftover">
              Matnda to‘ldirilmagan joylar qoldi: {leftover.join(", ")} — muharrirda o‘zingiz yozing yoki o‘chiring.
            </p>
          )}
          <AiDisclaimer />
        </div>
      )}
    </AiSection>
  );
}
