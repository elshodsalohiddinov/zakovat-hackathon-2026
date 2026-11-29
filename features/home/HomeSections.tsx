"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { ArrowRight, ChevronDown, CloudUpload, Columns2, ImageIcon, ListChecks, Route } from "lucide-react";
import type { Actor } from "@/types/domain";
import { Badge, Skeleton, cx } from "@/components/ui/basic";
import { ScenarioTile } from "@/components/layout/brand";
import { useFaqs, useScenarioRows } from "@/lib/db/hooks";
import { setPendingReceipt } from "@/lib/pending-file";
import { validateFile } from "@/lib/security/sanitize";

type Persona = "hamma" | "xaridor" | "sotuvchi";
const PERSONA_ACTOR: Record<Persona, Actor | null> = { hamma: null, xaridor: "buyer", sotuvchi: "seller" };

/** «Eng ko‘p uchraydigan holatlar»: rangli plitkalar va haqiqiy auditoriya filtri. */
export function HomeScenarios({ initialPersona }: { initialPersona: Persona }) {
  const rows = useScenarioRows();
  const [persona, setPersona] = useState<Persona>(initialPersona);
  const actor = PERSONA_ACTOR[persona];
  const list = (rows ?? []).filter((s) => s.status === "active" && (!actor || s.actor === "all" || s.actor === actor));

  function choose(p: Persona) {
    setPersona(p);
    window.history.replaceState(null, "", p === "hamma" ? "/" : `/?rol=${p}`);
  }

  return (
    <section aria-labelledby="holatlar-title">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <h2 id="holatlar-title" className="text-xl font-bold tracking-tight sm:text-2xl">
          Eng ko‘p uchraydigan holatlar
        </h2>
        <Link href="/holatlar" className="inline-flex min-h-10 items-center gap-1 text-sm font-semibold text-primary hover:underline" data-testid="home-all-scenarios">
          Barchasini ko‘rish <ArrowRight className="size-4" aria-hidden />
        </Link>
      </div>
      <div className="mt-3 flex w-full rounded-xl border border-line bg-surface p-1 sm:inline-flex sm:w-auto" role="radiogroup" aria-label="Kim sifatida">
        {(["hamma", "xaridor", "sotuvchi"] as const).map((p) => (
          <button
            key={p}
            type="button"
            role="radio"
            aria-checked={persona === p}
            data-testid={`persona-${p}`}
            onClick={() => choose(p)}
            className={cx("uiverse-button min-h-10 flex-1 rounded-lg px-2 text-[13px] font-semibold sm:flex-none sm:px-4 sm:text-sm", persona === p ? "bg-primary text-white shadow-sm" : "text-muted hover:bg-tint/50 hover:text-ink")}
          >
            {p === "hamma" ? "Hammasi" : p === "xaridor" ? "Xaridorman" : "Sotuvchiman"}
          </button>
        ))}
      </div>
      <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5" data-testid="home-scenarios" data-persona={persona} aria-busy={rows === undefined}>
        {rows === undefined
          ? Array.from({ length: 10 }, (_, i) => (
              <li key={i}>
                <Skeleton className="h-[118px]" />
              </li>
            ))
          : list.map((s) => (
              <li key={s.id}>
                <Link
                  href={`/holatlar/${s.slug}`}
                  data-testid="scenario-card"
                  data-slug={s.slug}
                  className="uiverse-scenario-card flex h-[118px] flex-col items-center justify-center gap-2.5 rounded-2xl border border-line bg-surface px-2 text-center shadow-card"
                >
                  <span className="uiverse-icon"><ScenarioTile name={s.icon} size="lg" /></span>
                  <span className="line-clamp-2 text-[13.5px] leading-tight font-semibold">{s.titleUz}</span>
                </Link>
              </li>
            ))}
      </ul>
    </section>
  );
}

const RECEIPT_FEATURES = [
  { icon: ImageIcon, tone: "bg-tile-orange-bg text-tile-orange", title: "Rasmni ixcham saqlaydi", text: "asl fayl o‘zgarmaydi" },
  { icon: Columns2, tone: "bg-tile-violet-bg text-tile-violet", title: "Maydonlarni solishtiradi", text: "summa, sana, ID" },
  { icon: ListChecks, tone: "bg-tile-green-bg text-tile-green", title: "Natijani aniq aytadi", text: "mos · farq bor · ma’lumot yetarli emas" },
  { icon: Route, tone: "bg-tile-blue-bg text-tile-blue", title: "Keyingi qadamni ko‘rsatadi", text: "nima qilish kerak?" },
];

/** «Chekni tez tekshirish»: tanlangan rasm tekshiruv sahifasiga uzatiladi (xotirada, serverga emas). */
export function QuickReceiptCard() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");
  const [over, setOver] = useState(false);
  const [busy, setBusy] = useState(false);

  async function take(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    const err = await validateFile(file);
    if (err) {
      setError(err);
      setBusy(false);
      return;
    }
    setPendingReceipt(file);
    router.push("/tekshiruv?tab=chek");
  }

  return (
    <section aria-labelledby="tez-chek-title" className="uiverse-card rounded-3xl border border-line bg-surface p-4 shadow-card sm:p-5">
      <div className="flex items-center gap-2.5">
        <span className="grid size-10 place-items-center rounded-xl bg-tint text-primary">
          <CloudUpload className="size-5" aria-hidden />
        </span>
        <h2 id="tez-chek-title" className="text-lg font-bold">
          Chekni tez tekshirish
        </h2>
        <Badge tone="primary">MVP</Badge>
      </div>
      <p className="mt-2 text-sm text-muted">Chek rasmini yuklang, summa va sanani kiriting — tizim ularni bank ilovangizda o‘zingiz ko‘rgan kirim bilan solishtiradi.</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setOver(true);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setOver(false);
            void take(e.dataTransfer.files?.[0]);
          }}
          className={cx("uiverse-upload flex min-h-36 flex-col items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed p-4 text-center", over ? "border-primary bg-tint" : "border-primary-line bg-bg")}
        >
          <CloudUpload className="size-7 text-primary" aria-hidden />
          <p className="text-sm font-semibold">Chek rasmini yuklang</p>
          <p className="text-xs text-muted">JPG, PNG, WebP · 15 MB gacha</p>
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={busy}
            data-testid="home-receipt-pick"
            className="uiverse-button mt-1 inline-flex min-h-10 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60"
          >
            <ImageIcon className="size-4" aria-hidden /> Rasm tanlash
          </button>
          <input
            ref={inputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="sr-only"
            tabIndex={-1}
            aria-label="Chek rasmini tanlash"
            data-testid="home-receipt-file"
            onChange={(e) => {
              void take(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
          {error && (
            <p role="alert" className="text-xs font-medium text-danger" data-testid="home-receipt-error">
              {error}
            </p>
          )}
        </div>
        <ul className="space-y-1.5">
          {RECEIPT_FEATURES.map((f) => (
            <li key={f.title} className="uiverse-action-card flex items-center gap-2.5 rounded-xl border border-line px-3 py-2">
              <span className={cx("grid size-8 shrink-0 place-items-center rounded-lg", f.tone)}>
                <f.icon className="size-4" aria-hidden />
              </span>
              <span className="min-w-0 text-[13px] leading-tight">
                <span className="block font-semibold">{f.title}</span>
                <span className="text-muted">({f.text})</span>
              </span>
            </li>
          ))}
        </ul>
      </div>
      <p className="mt-3 text-xs text-muted">Bank bilan ulanmagan: natija bank tasdig‘i emas.</p>
    </section>
  );
}

export function FaqPreview() {
  const faqs = useFaqs()
    .filter((f) => f.published)
    .slice(0, 3);
  return (
    <div className="space-y-2">
      {faqs.map((f) => (
        <details key={f.id} className="uiverse-accordion group rounded-2xl border border-line bg-surface px-4 py-0.5 shadow-card">
          <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 text-[15px] font-semibold">
            {f.question}
            <ChevronDown className="size-5 shrink-0 text-muted transition-transform group-open:rotate-180" aria-hidden />
          </summary>
          <p className="pb-3 text-sm text-muted">{f.answer}</p>
        </details>
      ))}
    </div>
  );
}
