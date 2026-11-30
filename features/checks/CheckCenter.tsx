"use client";

import { type KeyboardEvent, useRef, useState } from "react";
import { ChevronDown, Link2, Lock, MessageSquareText, Receipt } from "lucide-react";
import { Container, cx } from "@/components/ui/basic";
import { ReceiptCheck } from "@/features/checks/ReceiptCheck";
import { UrlQrCheck } from "@/features/checks/UrlQrCheck";
import { MessageCheck } from "@/features/checks/MessageCheck";

export type CheckTab = "chek" | "havola" | "xabar";

const TABS: { id: CheckTab; label: string; short: string; text: string; icon: typeof Receipt; tone: string }[] = [
  { id: "chek", label: "To‘lov cheki", short: "Chek", text: "Chek va bank kirimini solishtirish", icon: Receipt, tone: "bg-tile-rose-bg text-tile-rose" },
  { id: "havola", label: "Havola yoki QR", short: "Havola / QR", text: "Manzilni ochmasdan tahlil qilish", icon: Link2, tone: "bg-tile-violet-bg text-tile-violet" },
  { id: "xabar", label: "Xabar", short: "Xabar", text: "SMS, Telegram, Instagram matni", icon: MessageSquareText, tone: "bg-tile-sky-bg text-tile-sky" },
];

const HEAD: Record<CheckTab, { title: string; text: string }> = {
  chek: { title: "To‘lov chekini tekshirish", text: "Chek va bank ilovangizdagi kirimni solishtiring: farq bo‘lsa, aniq ko‘rsatiladi." },
  havola: { title: "Havola va QR tekshiruvi", text: "Havola ochilmaydi: faqat yozilishi va QR ichidagi matn qurilmangizda tahlil qilinadi." },
  xabar: { title: "Xabar matnini tekshirish", text: "SMS yoki chatdagi matndan firibgarlik belgilarini sabablari bilan toping." },
};

export function CheckCenter({ initialTab, sample }: { initialTab: CheckTab; sample?: boolean }) {
  const [tab, setTab] = useState<CheckTab>(initialTab);
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});

  function choose(id: CheckTab) {
    setTab(id);
    window.history.replaceState(null, "", `/tekshiruv?tab=${id}`);
  }

  function onKey(e: KeyboardEvent<HTMLDivElement>) {
    const i = TABS.findIndex((t) => t.id === tab);
    let next = -1;
    if (e.key === "ArrowRight") next = (i + 1) % TABS.length;
    if (e.key === "ArrowLeft") next = (i - 1 + TABS.length) % TABS.length;
    if (e.key === "Home") next = 0;
    if (e.key === "End") next = TABS.length - 1;
    if (next < 0) return;
    e.preventDefault();
    choose(TABS[next].id);
    refs.current[TABS[next].id]?.focus();
  }

  return (
    <Container className="py-6 sm:py-8">
      <p className="text-xs font-bold tracking-wider text-primary uppercase">Mustaqil tekshiruv</p>
      <h1 className="mt-1 text-[26px] leading-tight font-bold tracking-tight sm:text-[32px]">{HEAD[tab].title}</h1>
      <p className="mt-1 text-[15px] text-muted">{HEAD[tab].text}</p>

      <div role="tablist" aria-label="Tekshiruv turi" onKeyDown={onKey} className="mt-4 grid grid-cols-3 gap-2">
        {TABS.map((t) => {
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              ref={(el) => {
                refs.current[t.id] = el;
              }}
              role="tab"
              type="button"
              id={`tab-${t.id}`}
              data-testid={`tab-${t.id}`}
              aria-selected={active}
              aria-controls={`panel-${t.id}`}
              tabIndex={active ? 0 : -1}
              onClick={() => choose(t.id)}
              className={cx(
                "flex min-h-14 items-center gap-2.5 rounded-2xl border p-2 text-left transition-colors duration-150 sm:p-3",
                active ? "border-primary bg-tint/70 ring-1 ring-primary" : "border-line bg-surface hover:border-primary-soft",
              )}
            >
              <span className={cx("hidden size-10 shrink-0 place-items-center rounded-xl sm:grid", t.tone)}>
                <t.icon className="size-5" aria-hidden />
              </span>
              <span className="min-w-0">
                <span className="flex items-center gap-1.5 text-[13.5px] leading-tight font-bold sm:text-[15px]">
                  <t.icon className={cx("size-4 shrink-0 sm:hidden", active ? "text-primary" : "text-muted")} aria-hidden />
                  <span className="sm:hidden">{t.short}</span>
                  <span className="hidden sm:inline">{t.label}</span>
                </span>
                <span className="mt-0.5 hidden text-[12.5px] text-muted md:block">{t.text}</span>
              </span>
            </button>
          );
        })}
      </div>

      <details className="group mt-3 rounded-xl border border-line bg-surface px-3 text-[13px]" data-testid="check-disclaimer">
        <summary className="flex min-h-10 cursor-pointer list-none items-center gap-2 text-muted">
          <Lock className="size-4 shrink-0 text-primary" aria-hidden />
          <span className="flex-1">Bank yoki davlat tasdig‘i emas. Lokal tekshiruv qurilmada; AI faqat rozilik va tugma bosilganda ishlaydi.</span>
          <span className="shrink-0 font-semibold text-primary">Batafsil</span>
          <ChevronDown className="size-4 shrink-0 text-primary transition-transform group-open:rotate-180" aria-hidden />
        </summary>
        <ul className="list-disc space-y-1 pb-3 pl-9 text-muted">
          <li>DalilBox bank, to‘lov tizimi yoki davlat organi bilan ulanmagan; to‘lovni tasdiqlamaydi.</li>
          <li>Natija — izohli qoidalar asosidagi belgilar. Bu firibgarlik ehtimoli foizi yoki huquqiy xulosa emas.</li>
          <li>Fayl va matnlar faqat shu brauzerda ishlanadi; saqlasangiz ham faqat shu qurilmada qoladi.</li>
          <li>AI tanlansa, ekranda ko‘rsatilgan maskalangan nusxa Gemini’ga yuboriladi; DalilBox serverida saqlanmaydi.</li>
        </ul>
      </details>

      <div className="mt-4">
        {TABS.map((t) => (
          <div key={t.id} role="tabpanel" id={`panel-${t.id}`} aria-labelledby={`tab-${t.id}`} hidden={tab !== t.id}>
            {t.id === "chek" && <ReceiptCheck split />}
            {t.id === "havola" && <UrlQrCheck split />}
            {t.id === "xabar" && <MessageCheck split sample={sample} />}
          </div>
        ))}
      </div>
    </Container>
  );
}
