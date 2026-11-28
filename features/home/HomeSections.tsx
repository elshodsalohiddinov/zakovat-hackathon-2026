"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { ArrowRight, ChevronDown } from "lucide-react";
import { Button, ButtonLink, Card, Skeleton, cx } from "@/components/ui/basic";
import { ScenarioCard } from "@/components/scenarios/ScenarioCard";
import { useFaqs, useScenarioRows } from "@/lib/db/hooks";

type Persona = "hamma" | "xaridor" | "sotuvchi";

const TIPS: Record<Persona, { title: string; text: string; href: string; cta: string }[]> = {
  hamma: [
    { title: "Kod so‘rashsa — to‘xtang", text: "SMS kod, PIN va CVV ni hech kimga aytmang.", href: "/qollanma#otp-kodni-bermang", cta: "Qo‘llanmani o‘qish" },
    { title: "Shubhali xabarni tekshiring", text: "Xabardagi bosim va so‘rov belgilarini ko‘ring.", href: "/tekshiruv?tab=xabar", cta: "Xabarni tekshirish" },
    { title: "Dalilni o‘sha zahoti saqlang", text: "Skrinshot va sanalar keyin juda kerak bo‘ladi.", href: "/dalillar/yangi", cta: "Yangi ish ochish" },
  ],
  xaridor: [
    { title: "To‘lashdan oldin do‘konni tekshiring", text: "Manzil yozilishi va oldindan to‘lov sharti ko‘p narsani aytadi.", href: "/holatlar/soxta-dokon", cta: "Do‘konni tekshirish" },
    { title: "Mahsulot kelmadimi?", text: "Sanalarni kiriting — voqealar ketma-ketligi tuziladi.", href: "/holatlar/mahsulot-kelmadi", cta: "Holatni ochish" },
    { title: "Xarid dalillarini saqlang", text: "E’lon, yozishma va to‘lov tasdig‘ini yig‘ing.", href: "/qollanma#dalillarni-saqlash", cta: "Qanday saqlash" },
  ],
  sotuvchi: [
    { title: "Chekka emas, kirimga ishoning", text: "Chek ma’lumotini bank ilovangizdagi kirim bilan solishtiring.", href: "/tekshiruv?tab=chek", cta: "Chekni solishtirish" },
    { title: "Kirimni mustaqil tekshirish", text: "Mahsulotni topshirishdan oldingi qadamlar.", href: "/qollanma#bank-kirimini-tekshirish", cta: "Qo‘llanmani o‘qish" },
    { title: "Soxta chek holati", text: "Nimani tekshirish va qaysi dalillarni saqlash kerak.", href: "/holatlar/soxta-chek", cta: "Holatni ochish" },
  ],
};

export function HomeScenarios() {
  const rows = useScenarioRows();
  const scenarios = (rows ?? []).filter((s) => s.status === "active");
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const [showAll, setShowAll] = useState(false);
  const raw = params.get("rol");
  const persona: Persona = raw === "xaridor" || raw === "sotuvchi" ? raw : "hamma";

  const list = scenarios.filter((s) => persona === "hamma" || s.actor === "all" || s.actor === (persona === "xaridor" ? "buyer" : "seller"));
  const visible = showAll ? list : list.slice(0, 6);

  return (
    <>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-[24px] font-bold tracking-tight sm:text-[30px]">Sizda qaysi holat bo‘ldi?</h2>
          <p className="mt-1 text-[15px] text-muted">Holatni tanlang — nimani tekshirish va qaysi dalillarni yig‘ishni ko‘rsatamiz.</p>
        </div>
        <div className="flex w-full rounded-xl border border-line bg-surface p-1 sm:inline-flex sm:w-auto" role="radiogroup" aria-label="Kim sifatida">
          {(["hamma", "xaridor", "sotuvchi"] as const).map((p) => (
            <button
              key={p}
              type="button"
              role="radio"
              aria-checked={persona === p}
              data-testid={`persona-${p}`}
              onClick={() => router.replace(p === "hamma" ? pathname : `${pathname}?rol=${p}`, { scroll: false })}
              className={cx("min-h-10 flex-1 rounded-lg px-2 text-[13px] font-semibold transition-colors duration-150 sm:flex-none sm:px-3.5 sm:text-sm", persona === p ? "bg-primary text-white" : "text-muted hover:text-ink")}
            >
              {p === "hamma" ? "Hammasi" : p === "xaridor" ? "Xaridorman" : "Sotuvchiman"}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3" data-testid="home-scenarios" aria-busy={rows === undefined}>
        {rows === undefined
          ? Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-24" />)
          : visible.map((s) => <ScenarioCard key={s.id} scenario={s} compact />)}
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        {list.length > 6 && (
          <Button variant="outline" onClick={() => setShowAll((v) => !v)} aria-expanded={showAll} data-testid="home-show-all">
            {showAll ? "Kamroq ko‘rsatish" : `Yana ${list.length - 6} ta holat`} <ChevronDown className={cx("size-4 transition-transform", showAll && "rotate-180")} aria-hidden />
          </Button>
        )}
        <ButtonLink href="/holatlar" variant="ghost" data-testid="home-all-scenarios">
          Barchasini ko‘rish <ArrowRight className="size-4" aria-hidden />
        </ButtonLink>
      </div>

      <div className="mt-8 grid gap-3 md:grid-cols-3" data-testid="persona-tips" data-persona={persona}>
        {TIPS[persona].map((t) => (
          <Card key={t.title} className="flex flex-col">
            <p className="font-bold">{t.title}</p>
            <p className="mt-1 text-sm text-muted">{t.text}</p>
            <Link href={t.href} className="mt-3 inline-flex min-h-9 items-center gap-1 text-sm font-semibold text-primary hover:underline">
              {t.cta} <ArrowRight className="size-4" aria-hidden />
            </Link>
          </Card>
        ))}
      </div>
    </>
  );
}

export function FaqPreview() {
  const faqs = useFaqs()
    .filter((f) => f.published)
    .slice(0, 3);
  return (
    <div className="space-y-2">
      {faqs.map((f) => (
        <details key={f.id} className="group rounded-2xl border border-line bg-surface px-5 py-1 shadow-card">
          <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 font-semibold">
            {f.question}
            <ChevronDown className="size-5 shrink-0 text-muted transition-transform group-open:rotate-180" aria-hidden />
          </summary>
          <p className="pb-4 text-sm text-muted">{f.answer}</p>
        </details>
      ))}
    </div>
  );
}
