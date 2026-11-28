"use client";

import { useState } from "react";
import { RotateCcw, Trash2 } from "lucide-react";
import type { AnalysisResult } from "@/types/domain";
import { Button, ButtonLink, Callout, Card, DemoBadge } from "@/components/ui/basic";
import { FileDrop, Input, Textarea } from "@/components/ui/form";
import { FilePreview } from "@/components/common/FilePreview";
import { ResultView } from "@/features/checks/ResultView";
import { SaveToCaseDialog } from "@/features/checks/SaveToCaseDialog";
import { type BankFields, type BankSeen, type ReceiptFields, compareLabel, compareReceipt, parseAmount } from "@/lib/receipt/compare";
import { validateFile } from "@/lib/security/sanitize";

const EMPTY_RECEIPT: ReceiptFields = { amount: "", dateTime: "", txId: "", recipient: "", sender: "", note: "" };
const EMPTY_BANK: BankFields = { seen: "unchecked", amount: "", dateTime: "", note: "", orderId: "" };
const SEEN: { value: BankSeen; label: string }[] = [
  { value: "yes", label: "Ha, ko‘rdim" },
  { value: "no", label: "Yo‘q, kirim yo‘q" },
  { value: "unchecked", label: "Tekshirmadim" },
];

export function ReceiptCheck({ scenarioSlug }: { scenarioSlug?: string }) {
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState("");
  const [receipt, setReceipt] = useState<ReceiptFields>(EMPTY_RECEIPT);
  const [bank, setBank] = useState<BankFields>(EMPTY_BANK);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [demo, setDemo] = useState(false);
  const [saveOpen, setSaveOpen] = useState(false);

  const setR = (k: keyof ReceiptFields, v: string) => {
    setReceipt((p) => ({ ...p, [k]: v }));
    setResult(null);
  };
  const setB = (k: keyof BankFields, v: string) => {
    setBank((p) => ({ ...p, [k]: v }));
    setResult(null);
  };

  async function onFiles(files: File[]) {
    const f = files[0];
    const err = await validateFile(f);
    if (err) {
      setFileError(err);
      return;
    }
    setFileError("");
    setFile(f);
  }

  function reset() {
    setFile(null);
    setFileError("");
    setReceipt(EMPTY_RECEIPT);
    setBank(EMPTY_BANK);
    setErrors({});
    setResult(null);
    setDemo(false);
  }

  function fillDemo() {
    reset();
    setDemo(true);
    setReceipt({ amount: "250 000", dateTime: "2026-11-20T14:05", txId: "NAMUNA-0001", recipient: "Namuna sotuvchi", sender: "Namuna xaridor", note: "NAMUNA ma’lumot" });
    setBank({ ...EMPTY_BANK, seen: "unchecked" });
  }

  function compare() {
    const e: Record<string, string> = {};
    if (!Number.isFinite(parseAmount(receipt.amount))) e.amount = "Chekdagi summani to‘g‘ri kiriting (masalan, 250 000).";
    if (bank.seen === "yes" && !Number.isFinite(parseAmount(bank.amount))) e.bankAmount = "Bank ilovasida ko‘rgan summangizni kiriting.";
    setErrors(e);
    if (Object.keys(e).length > 0) {
      setResult(null);
      return;
    }
    setResult(compareReceipt(receipt, bank));
  }

  return (
    <div className="space-y-5">
      <Callout tone="warning" title="Bu tekshiruv bank tasdig‘i emas">
        Sayt bank bilan ulanmagan. U faqat siz kiritgan ma’lumotlarni solishtiradi. Rasm ko‘rinishidan chekning haqiqiyligi aniqlanmaydi.
      </Callout>

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-lg font-bold">1. Chek fayli (ixtiyoriy)</h3>
          <div className="flex items-center gap-2">
            {demo && <DemoBadge />}
            <Button variant="ghost" size="sm" onClick={fillDemo} data-testid="receipt-demo">
              Namuna bilan to‘ldirish
            </Button>
          </div>
        </div>
        <p className="mt-1 text-sm text-muted">Fayl faqat brauzeringizda qoladi va hech qayerga yuborilmaydi.</p>
        <div className="mt-3">
          {file ? (
            <div className="space-y-2">
              <FilePreview blob={file} name={file.name} mime={file.type} bytes={file.size} />
              <Button variant="outline" size="sm" onClick={() => setFile(null)}>
                <Trash2 className="size-4" aria-hidden /> Faylni olib tashlash
              </Button>
            </div>
          ) : (
            <FileDrop label="Chek rasmini tanlang yoki shu yerga tashlang" hint="PNG, JPG, WebP yoki PDF · eng ko‘pi 8 MB" accept="image/png,image/jpeg,image/webp,application/pdf" onFiles={onFiles} testId="receipt-file" />
          )}
          {fileError && (
            <p role="alert" className="mt-2 text-sm font-medium text-danger" data-testid="file-error">
              {fileError}
            </p>
          )}
        </div>
        <p className="mt-3 text-[13px] text-muted">Avtomatik o‘qish (OCR) bu versiyada ulanmagan. Ma’lumotlarni chekka qarab qo‘lda kiriting.</p>
      </Card>

      <Card>
        <h3 className="text-lg font-bold">2. Chekda nima yozilgan?</h3>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          <Input label="Summa (UZS)" inputMode="decimal" placeholder="250 000" value={receipt.amount} onChange={(e) => setR("amount", e.target.value)} error={errors.amount} required data-testid="receipt-amount" />
          <Input label="To‘lov sanasi va vaqti" type="datetime-local" value={receipt.dateTime} onChange={(e) => setR("dateTime", e.target.value)} data-testid="receipt-datetime" />
          <Input label="Tranzaksiya ID (ixtiyoriy)" value={receipt.txId} onChange={(e) => setR("txId", e.target.value)} maxLength={80} />
          <Input label="Qabul qiluvchi nomi (ixtiyoriy)" value={receipt.recipient} onChange={(e) => setR("recipient", e.target.value)} maxLength={120} />
          <Input label="Yuboruvchi (ixtiyoriy)" value={receipt.sender} onChange={(e) => setR("sender", e.target.value)} maxLength={120} />
          <Input label="Izoh (ixtiyoriy)" value={receipt.note} onChange={(e) => setR("note", e.target.value)} maxLength={200} />
        </div>
      </Card>

      <Card>
        <h3 className="text-lg font-bold">3. Bank ilovangizda pul tushganini shaxsan ko‘rdingizmi?</h3>
        <p className="mt-1 text-sm text-muted">Bank ilovasini o‘zingiz oching. Bu yerga login, parol yoki karta ma’lumotini kiritish so‘ralmaydi.</p>
        <div className="mt-3 grid gap-2 sm:grid-cols-3" role="radiogroup" aria-label="Bank ilovasida kirim">
          {SEEN.map((o) => (
            <button
              key={o.value}
              type="button"
              role="radio"
              aria-checked={bank.seen === o.value}
              data-testid={`bank-seen-${o.value}`}
              onClick={() => setB("seen", o.value)}
              className={`min-h-11 rounded-xl border px-3 text-sm font-semibold transition-colors ${bank.seen === o.value ? "border-primary bg-tint text-primary-dark" : "border-line bg-surface hover:border-primary-soft"}`}
            >
              {o.label}
            </button>
          ))}
        </div>
        {bank.seen === "yes" && (
          <div className="mt-4 grid animate-fade-in gap-4 sm:grid-cols-2">
            <Input label="Bank ilovasida ko‘rgan summa (UZS)" inputMode="decimal" value={bank.amount} onChange={(e) => setB("amount", e.target.value)} error={errors.bankAmount} required data-testid="bank-amount" />
            <Input label="Kirim sanasi va vaqti" type="datetime-local" value={bank.dateTime} onChange={(e) => setB("dateTime", e.target.value)} data-testid="bank-datetime" />
            <Input label="Tranzaksiya yoki buyurtma ID (ixtiyoriy)" value={bank.orderId} onChange={(e) => setB("orderId", e.target.value)} maxLength={80} />
            <Textarea label="Izoh (ixtiyoriy)" rows={2} value={bank.note} onChange={(e) => setB("note", e.target.value)} maxLength={300} />
          </div>
        )}
        <div className="mt-5 flex flex-wrap gap-2">
          <Button onClick={compare} data-testid="receipt-compare">
            Solishtirish
          </Button>
          <Button variant="outline" onClick={reset} data-testid="receipt-reset">
            <RotateCcw className="size-4" aria-hidden /> Yangi chek tekshirish
          </Button>
        </div>
      </Card>

      {result && (
        <div className="space-y-3" aria-live="polite">
          <ResultView result={result} />
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => setSaveOpen(true)} data-testid="add-to-case">
              Dalillarimga qo‘shish
            </Button>
            <ButtonLink href="/qollanma#bank-kirimini-tekshirish" variant="outline">
              Tekshirish tavsiyalari
            </ButtonLink>
          </div>
        </div>
      )}

      {saveOpen && result && (
        <SaveToCaseDialog
          open
          onClose={() => setSaveOpen(false)}
          result={result}
          inputSummary={`Chek solishtiruvi: ${compareLabel(result.compare)}. Chekdagi summa: ${receipt.amount || "—"} UZS.`}
          file={file}
          scenarioSlug={scenarioSlug ?? "soxta-chek"}
          defaultTitle={demo ? "NAMUNA: chek tekshiruvi" : "To‘lov cheki tekshiruvi"}
          defaultRole="seller"
          isDemo={demo}
        />
      )}
    </div>
  );
}
