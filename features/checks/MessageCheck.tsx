"use client";

import { useState } from "react";
import { ClipboardPaste, RotateCcw } from "lucide-react";
import type { AnalysisResult } from "@/types/domain";
import { Button, ButtonLink, Card, DemoBadge } from "@/components/ui/basic";
import { Select, Textarea } from "@/components/ui/form";
import { useToast } from "@/components/ui/overlay";
import { CheckHelp, CheckLayout, ResultView } from "@/features/checks/ResultView";
import { SaveToCaseDialog } from "@/features/checks/SaveToCaseDialog";
import { useRules, useSources } from "@/lib/db/hooks";
import { analyzeText } from "@/lib/rules/engine";
import { MAX_TEXT } from "@/lib/security/sanitize";
import { DEMO_MESSAGES } from "@/data/default-content";
import { AiMessage } from "@/features/ai/AiMessage";

const SOURCES = ["SMS", "Telegram", "Instagram", "Email", "Boshqa"];

export function MessageCheck({ scenarioSlug, scenarioId, split, sample }: { scenarioSlug?: string; scenarioId?: string; split?: boolean; sample?: boolean }) {
  const rules = useRules();
  const sources = useSources();
  const toast = useToast();
  const [source, setSource] = useState("Telegram");
  const [text, setText] = useState(sample ? DEMO_MESSAGES[0].text : "");
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState("");
  const [demo, setDemo] = useState(Boolean(sample));
  const [saveOpen, setSaveOpen] = useState(false);

  const words = text.trim() ? text.trim().split(/\s+/).length : 0;

  function change(v: string, isDemo = false) {
    setText(v.slice(0, MAX_TEXT));
    setDemo(isDemo);
    setResult(null);
    setError("");
  }

  function check() {
    if (text.trim().length < 3) {
      setResult(null);
      setError("Xabar matnini kiriting (kamida bir necha so‘z).");
      return;
    }
    setError("");
    setResult(analyzeText(text, rules, { scenarioId, sourceLabel: source }));
  }

  async function paste() {
    try {
      const clip = await navigator.clipboard.readText();
      if (clip) change(clip);
      else toast("Xotirada matn yo‘q.", "info");
    } catch {
      toast("Brauzer xotiradan o‘qishga ruxsat bermadi. Matnni qo‘lda qo‘ying (Ctrl+V).", "info");
    }
  }

  const form = (
    <Card>
      <div className="grid gap-3 sm:grid-cols-[180px_1fr]">
        <Select label="Xabar manbasi" value={source} onChange={(e) => setSource(e.target.value)} data-testid="msg-source">
          {SOURCES.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </Select>
        <Select
          label="Namuna xabarlar"
          value=""
          onChange={(e) => {
            const item = DEMO_MESSAGES.find((d) => d.label === e.target.value);
            if (item) change(item.text, true);
          }}
          data-testid="msg-demo"
        >
          <option value="">Namunani tanlang…</option>
          {DEMO_MESSAGES.map((d) => (
            <option key={d.label} value={d.label}>
              {d.label}
            </option>
          ))}
        </Select>
      </div>
      <div className="mt-3">
        <Textarea
          label="Xabar matni"
          rows={6}
          value={text}
          onChange={(e) => change(e.target.value)}
          maxLength={MAX_TEXT}
          placeholder="Shubhali xabarni shu yerga qo‘ying…"
          error={error}
          helper="Matn serverga yoki AI xizmatiga yuborilmaydi — brauzeringizda, izohli qoidalar bilan tekshiriladi."
          data-testid="msg-text"
          className="max-h-72"
        />
        <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
          <span data-testid="msg-counter">
            {text.length} / {MAX_TEXT} belgi · {words} so‘z
          </span>
          {demo && <DemoBadge />}
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button onClick={check} data-testid="msg-check">
          Tekshirish
        </Button>
        <Button variant="outline" onClick={paste}>
          <ClipboardPaste className="size-4" aria-hidden /> Xotiradan qo‘yish
        </Button>
        <Button variant="ghost" onClick={() => change("")} data-testid="msg-clear">
          <RotateCcw className="size-4" aria-hidden /> Tozalash
        </Button>
      </div>
    </Card>
  );

  const side = result ? (
    <ResultView
      result={result}
      sources={sources}
      focusOnMount
      actions={
        <>
          <Button onClick={() => setSaveOpen(true)} data-testid="add-to-case">
            Dalilga saqlash
          </Button>
          <ButtonLink href="/murojaat" variant="outline">
            Murojaat tayyorlash
          </ButtonLink>
          <Button variant="ghost" onClick={() => change("")} data-testid="msg-new">
            Boshqa xabar
          </Button>
        </>
      }
    />
  ) : split ? (
    <CheckHelp
      title="Xabar tahlili nima qiladi?"
      checks={["SMS-kod, karta, parol so‘rash va shoshiltirish belgilarini topadi", "Qisqartirilgan va shubhali havolalarni ko‘rsatadi", "Har bir belgi uchun sabab va tavsiya beradi"]}
      notChecked={["Yuboruvchining kimligini aniqlamaydi", "Foiz yoki «xavfsiz» degan hukm chiqarmaydi"]}
    />
  ) : null;

  return (
    <>
      <CheckLayout
        split={split}
        form={
          <>
            {form}
            <AiMessage text={text} platform={source} localCount={result?.findings.length} scenarioSlug={scenarioSlug} />
          </>
        }
        side={side}
      />
      {saveOpen && result && (
        <SaveToCaseDialog
          open
          onClose={() => setSaveOpen(false)}
          result={result}
          inputSummary={`${source} xabari: ${text.slice(0, 400)}`}
          scenarioSlug={scenarioSlug ?? "ijtimoiy-tarmoq"}
          defaultTitle={`Shubhali ${source} xabari`}
          isDemo={demo}
        />
      )}
    </>
  );
}
