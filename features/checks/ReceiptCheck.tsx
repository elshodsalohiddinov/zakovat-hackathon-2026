"use client";

import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, CircleCheck, CircleHelp, CircleX, FileText, Pencil, RotateCcw, Trash2 } from "lucide-react";
import type { AnalysisResult } from "@/types/domain";
import { Button, ButtonLink, Card, DemoBadge, cx } from "@/components/ui/basic";
import { FileDrop, Input, Textarea } from "@/components/ui/form";
import { FileRow } from "@/components/common/Files";
import { CheckHelp, CheckLayout, ResultView } from "@/features/checks/ResultView";
import { SaveToCaseDialog } from "@/features/checks/SaveToCaseDialog";
import { type BankFields, type BankSeen, type CompareRow, type ReceiptFields, compareLabel, compareReceipt, compareRows, formatAmount, parseAmount } from "@/lib/receipt/compare";
import { MAX_FILE_LABEL, validateFile } from "@/lib/security/sanitize";
import { takePendingReceipt } from "@/lib/pending-file";
import { AiReceipt } from "@/features/ai/AiReceipt";

const EMPTY_RECEIPT: ReceiptFields = { amount: "", dateTime: "", txId: "", recipient: "", sender: "", note: "" };
const EMPTY_BANK: BankFields = { seen: "unchecked", amount: "", dateTime: "", note: "", orderId: "" };
const SEEN: { value: BankSeen; label: string; hint: string }[] = [
  { value: "yes", label: "Ha, ko‘rdim", hint: "Summani kiritasiz" },
  { value: "no", label: "Yo‘q, kirim yo‘q", hint: "Pul tushmagan" },
  { value: "unchecked", label: "Hali tekshirmadim", hint: "Avval bankni oching" },
];
const STEPS = ["Chek ma’lumotlari", "Bank bilan solishtirish", "Natija"];

function Stepper({ current }: { current: number }) {
  return (
    <ol className="flex items-center gap-1.5 text-[12.5px] font-semibold" aria-label="Bosqichlar" data-testid="receipt-steps">
      {STEPS.map((s, i) => {
        const n = i + 1;
        const state = n < current ? "done" : n === current ? "now" : "next";
        return (
          <li key={s} className="flex min-w-0 flex-1 items-center gap-1.5" aria-current={state === "now" ? "step" : undefined}>
            <span className={cx("grid size-6 shrink-0 place-items-center rounded-full text-xs", state === "now" ? "bg-primary text-white" : state === "done" ? "bg-success-bg text-success" : "bg-bg text-muted ring-1 ring-line")}>
              {state === "done" ? <CircleCheck className="size-4" aria-hidden /> : n}
            </span>
            <span className={cx("truncate", state === "next" ? "text-muted" : "text-ink", state !== "now" && "hidden sm:inline")}>{s}</span>
            {n < STEPS.length && <span className="h-px min-w-3 flex-1 bg-line" aria-hidden />}
          </li>
        );
      })}
    </ol>
  );
}

const ROW_ICON = {
  ok: <CircleCheck className="size-4 text-success" aria-hidden />,
  diff: <CircleX className="size-4 text-danger" aria-hidden />,
  none: <CircleHelp className="size-4 text-muted" aria-hidden />,
};
const ROW_LABEL = { ok: "Mos", diff: "Farq", none: "Solishtirilmadi" };

export function CompareTable({ rows }: { rows: CompareRow[] }) {
  return (
    <div className="overflow-hidden rounded-xl border border-line" data-testid="compare-table">
      <table className="w-full table-fixed text-[13px]">
        <caption className="sr-only">Chek va bank ilovasidagi ma’lumotlar solishtiruvi</caption>
        <thead className="bg-bg text-left text-xs text-muted">
          <tr>
            <th scope="col" className="w-[26%] px-2.5 py-2 font-semibold">Maydon</th>
            <th scope="col" className="px-2.5 py-2 font-semibold">Chekda</th>
            <th scope="col" className="px-2.5 py-2 font-semibold">Bank ilovasida</th>
            <th scope="col" className="w-[24%] px-2.5 py-2 font-semibold">Holat</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.label} className="border-t border-line align-top" data-testid="compare-row" data-status={r.status}>
              <th scope="row" className="px-2.5 py-2 text-left font-semibold">{r.label}</th>
              <td className="px-2.5 py-2 break-words">{r.receipt}</td>
              <td className="px-2.5 py-2 break-words">{r.bank}</td>
              <td className="px-2.5 py-2">
                <span className="inline-flex items-center gap-1 font-semibold">
                  {ROW_ICON[r.status]} {ROW_LABEL[r.status]}
                </span>
                {r.note && (
                  <span className="mt-0.5 block text-xs font-semibold text-danger" data-testid="compare-note">
                    {r.note}
                  </span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function ReceiptCheck({ scenarioSlug, split }: { scenarioSlug?: string; split?: boolean }) {
  const [step, setStep] = useState<1 | 2>(1);
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState("");
  const [receipt, setReceipt] = useState<ReceiptFields>(EMPTY_RECEIPT);
  const [bank, setBank] = useState<BankFields>(EMPTY_BANK);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [rows, setRows] = useState<CompareRow[]>([]);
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

  useEffect(() => {
    // Bosh sahifadagi kartada tanlangan fayl (modul xotirasidagi tashqi holat) bir marta olinadi.
    const pending = takePendingReceipt();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- tashqi manbadan bir martalik o'qish
    if (pending) void onFiles([pending]);
  }, []);

  function reset() {
    setStep(1);
    setFile(null);
    setFileError("");
    setReceipt(EMPTY_RECEIPT);
    setBank(EMPTY_BANK);
    setErrors({});
    setResult(null);
    setRows([]);
    setDemo(false);
  }

  function fillDemo() {
    reset();
    setDemo(true);
    setReceipt({ amount: "250 000", dateTime: "2026-11-20T14:05", txId: "TX-0001", recipient: "Sotuvchi (namuna)", sender: "Xaridor (namuna)", note: "" });
  }

  function next() {
    if (!Number.isFinite(parseAmount(receipt.amount))) {
      setErrors({ amount: "Chekdagi summani to‘g‘ri kiriting (masalan, 250 000)." });
      return;
    }
    setErrors({});
    setStep(2);
  }

  function compare() {
    const e: Record<string, string> = {};
    if (!Number.isFinite(parseAmount(receipt.amount))) e.amount = "Chekdagi summani to‘g‘ri kiriting (masalan, 250 000).";
    if (bank.seen === "yes" && !Number.isFinite(parseAmount(bank.amount))) e.bankAmount = "Bank ilovasida ko‘rgan summangizni kiriting.";
    setErrors(e);
    if (e.amount) {
      setStep(1);
      setResult(null);
      return;
    }
    if (e.bankAmount) {
      setResult(null);
      return;
    }
    setResult(compareReceipt(receipt, bank));
    setRows(compareRows(receipt, bank));
  }

  const stepOne = (
    <Card className={cx(step !== 1 && "hidden")} data-testid="receipt-step-1">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-[17px] font-bold">1. Chekda nima yozilgan?</h3>
        <div className="flex items-center gap-2">
          {demo && <DemoBadge />}
          <Button variant="ghost" size="sm" onClick={fillDemo} data-testid="receipt-demo">
            Namuna bilan to‘ldirish
          </Button>
        </div>
      </div>
      <div className="mt-3">
        {file ? (
          <FileRow
            blob={file}
            name={file.name}
            mime={file.type}
            bytes={file.size}
            testId="receipt-file-row"
            actions={
              <button type="button" onClick={() => setFile(null)} className="inline-flex min-h-9 items-center gap-1 rounded-lg px-2 text-xs font-semibold text-danger hover:bg-danger-bg" data-testid="receipt-file-remove">
                <Trash2 className="size-3.5" aria-hidden /> O‘chirish
              </button>
            }
          />
        ) : (
          <FileDrop label="Chek rasmini tanlang yoki shu yerga tashlang (ixtiyoriy)" hint={`PNG, JPG, WebP yoki PDF · eng ko‘pi ${MAX_FILE_LABEL} · faqat brauzerda qoladi`} accept="image/png,image/jpeg,image/webp,application/pdf" onFiles={onFiles} testId="receipt-file" />
        )}
        {fileError && (
          <p role="alert" className="mt-2 text-sm font-medium text-danger" data-testid="file-error">
            {fileError}
          </p>
        )}
        <p className="mt-2 text-[12.5px] text-muted">Avtomatik o‘qish (OCR) ulanmagan — summani chekka qarab o‘zingiz kiriting yoki ixtiyoriy AI o‘qishdan foydalaning.</p>
      </div>
      {file && (
        <div className="mt-3">
          <AiReceipt
            file={file}
            onApply={(v) => {
              setReceipt((p) => ({ ...p, amount: v.amount ?? p.amount, dateTime: v.dateTime ?? p.dateTime, txId: v.txId ?? p.txId, recipient: v.recipient ?? p.recipient, sender: v.sender ?? p.sender }));
              setResult(null);
            }}
          />
        </div>
      )}
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <Input label="Summa (UZS)" inputMode="decimal" placeholder="250 000" value={receipt.amount} onChange={(e) => setR("amount", e.target.value)} error={errors.amount} required data-testid="receipt-amount" />
        <Input label="To‘lov sanasi va vaqti" type="datetime-local" value={receipt.dateTime} onChange={(e) => setR("dateTime", e.target.value)} data-testid="receipt-datetime" />
        <Input label="Tranzaksiya ID (ixtiyoriy)" value={receipt.txId} onChange={(e) => setR("txId", e.target.value)} maxLength={80} data-testid="receipt-txid" />
        <Input label="Qabul qiluvchi (ixtiyoriy)" value={receipt.recipient} onChange={(e) => setR("recipient", e.target.value)} maxLength={120} />
      </div>
      <details className="group mt-3">
        <summary className="inline-flex min-h-9 cursor-pointer list-none items-center gap-1 text-sm font-semibold text-primary">Qo‘shimcha maydonlar</summary>
        <div className="mt-2 grid gap-3 sm:grid-cols-2">
          <Input label="Yuboruvchi (ixtiyoriy)" value={receipt.sender} onChange={(e) => setR("sender", e.target.value)} maxLength={120} />
          <Input label="Izoh (ixtiyoriy)" value={receipt.note} onChange={(e) => setR("note", e.target.value)} maxLength={200} />
        </div>
      </details>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button onClick={next} data-testid="receipt-next">
          Keyingi: bank bilan solishtirish <ArrowRight className="size-4" aria-hidden />
        </Button>
        <Button variant="outline" onClick={reset} data-testid="receipt-reset-1">
          <RotateCcw className="size-4" aria-hidden /> Tozalash
        </Button>
      </div>
    </Card>
  );

  const stepTwo = (
    <Card className={cx(step !== 2 && "hidden")} data-testid="receipt-step-2">
      <div className="flex min-w-0 items-center gap-2 rounded-xl bg-bg px-3 py-2 text-[13px]" data-testid="receipt-summary">
        <FileText className="size-4 shrink-0 text-muted" aria-hidden />
        <span className="min-w-0 flex-1 truncate">
          Chek: <b>{formatAmount(parseAmount(receipt.amount)) || "—"} UZS</b>
          {receipt.dateTime && ` · ${receipt.dateTime.replace("T", " ")}`}
          {file && ` · ${file.name}`}
        </span>
        <button type="button" onClick={() => setStep(1)} className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-lg px-2 text-xs font-semibold text-primary hover:bg-tint" data-testid="receipt-edit">
          <Pencil className="size-3.5" aria-hidden /> Tahrirlash
        </button>
      </div>
      <h3 className="mt-4 text-[17px] font-bold">2. Bank ilovangizda shu kirimni ko‘rdingizmi?</h3>
      <p className="mt-1 text-[13.5px] text-muted">Bank ilovasini o‘zingiz oching (xabardagi havola orqali emas). Bu yerga login, parol yoki karta ma’lumoti kiritilmaydi.</p>
      <div className="mt-3 grid gap-2 sm:grid-cols-3" role="radiogroup" aria-label="Bank ilovasida kirim">
        {SEEN.map((o) => (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={bank.seen === o.value}
            data-testid={`bank-seen-${o.value}`}
            onClick={() => setB("seen", o.value)}
            className={cx("min-h-12 rounded-xl border px-3 py-2 text-left transition-colors", bank.seen === o.value ? "border-primary bg-tint ring-1 ring-primary" : "border-line bg-surface hover:border-primary-soft")}
          >
            <span className="block text-sm font-semibold">{o.label}</span>
            <span className="block text-xs text-muted">{o.hint}</span>
          </button>
        ))}
      </div>
      {bank.seen === "yes" && (
        <div className="mt-4 grid animate-fade-in gap-3 sm:grid-cols-2">
          <Input label="Bank ilovasida ko‘rgan summa (UZS)" inputMode="decimal" value={bank.amount} onChange={(e) => setB("amount", e.target.value)} error={errors.bankAmount} required data-testid="bank-amount" />
          <Input label="Kirim sanasi va vaqti" type="datetime-local" value={bank.dateTime} onChange={(e) => setB("dateTime", e.target.value)} data-testid="bank-datetime" />
          <Input label="Tranzaksiya yoki buyurtma ID (ixtiyoriy)" value={bank.orderId} onChange={(e) => setB("orderId", e.target.value)} maxLength={80} data-testid="bank-txid" />
          <Textarea label="Izoh (ixtiyoriy)" rows={2} value={bank.note} onChange={(e) => setB("note", e.target.value)} maxLength={300} />
        </div>
      )}
      <div className="mt-4 flex flex-wrap gap-2">
        <Button variant="outline" onClick={() => setStep(1)} data-testid="receipt-back">
          <ArrowLeft className="size-4" aria-hidden /> Ortga
        </Button>
        <Button onClick={compare} data-testid="receipt-compare">
          Solishtirish
        </Button>
        <Button variant="ghost" onClick={reset} data-testid="receipt-reset">
          <RotateCcw className="size-4" aria-hidden /> Yangi tekshiruv
        </Button>
      </div>
    </Card>
  );

  const side = result ? (
    <>
      <ResultView
        result={result}
        focusOnMount
        actions={
          <>
            <Button onClick={() => setSaveOpen(true)} data-testid="add-to-case">
              Ishga saqlash
            </Button>
            <ButtonLink href="/murojaat" variant="outline" data-testid="receipt-to-complaint">
              Murojaat tayyorlash
            </ButtonLink>
            <Button variant="ghost" onClick={reset} data-testid="receipt-new">
              <RotateCcw className="size-4" aria-hidden /> Yangi tekshiruv
            </Button>
          </>
        }
      >
        <CompareTable rows={rows} />
      </ResultView>
    </>
  ) : split ? (
    <CheckHelp
      title="Chek tekshiruvi nima qiladi?"
      checks={["Chekdagi va bank ilovangizda ko‘rgan summani solishtiradi", "Vaqt va tranzaksiya ID farqini ko‘rsatadi", "Natijani dalil sifatida ishga saqlaydi"]}
      notChecked={["Chekning soxta yoki haqiqiyligini rasm bo‘yicha aniqlamaydi", "Bank bilan bog‘lanmaydi va to‘lovni tasdiqlamaydi"]}
    />
  ) : null;

  return (
    <>
      <CheckLayout
        split={split}
        form={
          <>
            <Stepper current={result ? 3 : step} />
            {stepOne}
            {stepTwo}
          </>
        }
        side={side}
      />
      {saveOpen && result && (
        <SaveToCaseDialog
          open
          onClose={() => setSaveOpen(false)}
          result={result}
          inputSummary={`Chek solishtiruvi: ${compareLabel(result.compare)}. Chekdagi summa: ${receipt.amount || "—"} UZS.`}
          file={file}
          scenarioSlug={scenarioSlug ?? "soxta-chek"}
          defaultTitle="To‘lov cheki tekshiruvi"
          defaultRole="seller"
          isDemo={demo}
        />
      )}
    </>
  );
}
