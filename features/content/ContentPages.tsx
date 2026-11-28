"use client";

import Link from "next/link";
import { type ReactNode, useMemo, useState } from "react";
import { BookOpen, ChevronDown, ExternalLink, Search, Trash2 } from "lucide-react";
import { Badge, Button, ButtonLink, Callout, Card, Container, EmptyState, PageHeader } from "@/components/ui/basic";
import { Checkbox, Input, Select, Textarea } from "@/components/ui/form";
import { ConfirmDialog, useToast } from "@/components/ui/overlay";
import { db, storageMessage } from "@/lib/db/db";
import { useCases, useFaqs, useGuides, useScenarios, useSources } from "@/lib/db/hooks";
import { logAudit, wipeUserData } from "@/lib/db/repo";
import { fmtDate } from "@/lib/format";
import { normalizeText } from "@/lib/rules/engine";
import { newId, nowIso, sanitizeText } from "@/lib/security/sanitize";
import type { Feedback, Source } from "@/types/domain";

/** Xavfsiz "markdown": faqat sarlavha (##), ro'yxat (-) va oddiy abzas. HTML bajarilmaydi. */
export function SafeText({ body }: { body: string }) {
  const blocks: ReactNode[] = [];
  let list: string[] = [];
  const flush = (key: string) => {
    if (list.length === 0) return;
    blocks.push(
      <ul key={key} className="list-disc space-y-1 pl-5 text-[15px] text-ink/90">
        {list.map((l, i) => (
          <li key={`${key}-${i}`}>{l}</li>
        ))}
      </ul>,
    );
    list = [];
  };
  body.split("\n").forEach((raw, i) => {
    const line = raw.trim();
    if (line.startsWith("- ")) {
      list.push(line.slice(2));
      return;
    }
    flush(`ul-${i}`);
    if (!line) return;
    if (line.startsWith("## ")) blocks.push(<h3 key={`h-${i}`} className="mt-4 text-[15px] font-bold first:mt-0">{line.slice(3)}</h3>);
    else blocks.push(<p key={`p-${i}`} className="text-[15px] text-ink/90">{line}</p>);
  });
  flush("ul-end");
  return <div className="space-y-2">{blocks}</div>;
}

function SourceLink({ source }: { source: Source }) {
  return (
    <a href={source.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-semibold text-primary hover:underline">
      {source.publisher} <ExternalLink className="size-3.5" aria-hidden />
    </a>
  );
}

export function GuidePage() {
  const guides = useGuides().filter((g) => g.published);
  const faqs = useFaqs().filter((f) => f.published);
  const sources = useSources();
  const scenarios = useScenarios();
  const [query, setQuery] = useState("");
  const q = normalizeText(query.trim());
  const shownGuides = useMemo(() => guides.filter((g) => !q || normalizeText(`${g.title} ${g.excerpt} ${g.body}`).includes(q)), [guides, q]);
  const shownFaqs = useMemo(() => faqs.filter((f) => !q || normalizeText(`${f.question} ${f.answer}`).includes(q)), [faqs, q]);

  return (
    <Container className="py-8 sm:py-10">
      <PageHeader eyebrow="Xavfsizlik qo‘llanmasi" title="Qo‘llanma va savollar" text="Qisqa, amaliy qadamlar. Bu yerdagi maslahatlar umumiy xarakterda — huquqiy yoki moliyaviy maslahat emas." />
      <div className="relative mt-6 max-w-xl">
        <Input label="Qo‘llanmadan qidirish" hideLabel placeholder="Qo‘llanma va savollardan qidirish" value={query} onChange={(e) => setQuery(e.target.value)} className="pl-10" data-testid="guide-search" />
        <Search className="pointer-events-none absolute top-3 left-3 size-5 text-muted" aria-hidden />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[260px_1fr]">
        <nav aria-label="Mavzular" className="hidden lg:block">
          <div className="sticky top-20 rounded-2xl border border-line bg-surface p-3">
            <p className="px-2 pb-1 text-xs font-bold text-muted uppercase">Mavzular</p>
            <ul>
              {shownGuides.map((g) => (
                <li key={g.id}>
                  <a href={`#${g.slug}`} className="flex min-h-10 items-center rounded-lg px-2 text-sm font-medium hover:bg-tint/60">
                    {g.title}
                  </a>
                </li>
              ))}
              <li>
                <a href="#savollar" className="flex min-h-10 items-center rounded-lg px-2 text-sm font-medium hover:bg-tint/60">
                  Ko‘p beriladigan savollar
                </a>
              </li>
            </ul>
          </div>
        </nav>

        <div className="min-w-0 space-y-4">
          {shownGuides.length === 0 && shownFaqs.length === 0 && <EmptyState icon={<Search className="size-6" aria-hidden />} title="Hech narsa topilmadi" text="Boshqa so‘z bilan qidirib ko‘ring." action={<Button onClick={() => setQuery("")}>Qidiruvni tozalash</Button>} />}
          {shownGuides.map((g) => {
            const related = scenarios.find((s) => s.slug === g.relatedScenarioSlug);
            const srcs = g.sourceIds.map((id) => sources.find((s) => s.id === id && s.enabled)).filter((s): s is Source => Boolean(s));
            return (
              <article key={g.id} id={g.slug} className="scroll-mt-24" data-testid="guide-article">
                <Card>
                  <Badge tone="primary">{g.category}</Badge>
                  <h2 className="mt-2 text-xl font-bold">{g.title}</h2>
                  <p className="mt-1 text-sm text-muted">{g.excerpt}</p>
                  <div className="mt-4">
                    <SafeText body={g.body} />
                  </div>
                  <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line pt-3 text-sm">
                    <ButtonLink href={related ? `/holatlar/${related.slug}` : "/dalillar/yangi"} size="sm" variant="secondary">
                      {related ? `«${related.titleUz}» holatini ochish` : "Dalil yig‘ishni boshlash"}
                    </ButtonLink>
                    {srcs.length > 0 ? (
                      <span className="text-muted">
                        Manba:{" "}
                        {srcs.map((s) => (
                          <span key={s.id} className="mr-2">
                            <SourceLink source={s} /> ({s.status === "reviewed" ? `ko‘rib chiqilgan ${fmtDate(s.checkedAt)}` : "tekshirilsin"})
                          </span>
                        ))}
                      </span>
                    ) : (
                      <span className="text-muted">Umumiy maslahat — rasmiy manbaga bog‘lanmagan.</span>
                    )}
                  </div>
                </Card>
              </article>
            );
          })}

          <section id="savollar" className="scroll-mt-24">
            <h2 className="mb-3 text-xl font-bold">Ko‘p beriladigan savollar</h2>
            <div className="space-y-2" data-testid="faq-list">
              {shownFaqs.map((f) => (
                <details key={f.id} id={f.id} className="group rounded-2xl border border-line bg-surface px-5 py-1 shadow-card">
                  <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 font-semibold">
                    {f.question}
                    <ChevronDown className="size-5 shrink-0 text-muted transition-transform group-open:rotate-180" aria-hidden />
                  </summary>
                  <p className="pb-4 text-sm text-muted">{f.answer}</p>
                </details>
              ))}
            </div>
          </section>
          <Callout tone="neutral" title="Shoshilinch holatda">
            Pul yechilgan yoki kod aytib qo‘ygan bo‘lsangiz, bankingizning rasmiy ilovasiga o‘zingiz kirib kartani bloklang. Telefon raqamlarini faqat kartangiz yoki bankning rasmiy saytidan oling.
          </Callout>
        </div>
      </div>
    </Container>
  );
}

export function SourcesPage() {
  const sources = useSources().filter((s) => s.enabled);
  return (
    <Container className="py-8 sm:py-10">
      <PageHeader eyebrow="Manbalar reestri" title="Tashqi manbalar" text="Saytda tilga olingan tashqi manbalar. «Tekshirilsin» belgisi manba hali jamoa tomonidan ochib ko‘rib chiqilmaganini bildiradi." />
      <Callout tone="warning" className="mt-6" title="Bu ro‘yxat rasmiy tasdiq emas">
        «Ko‘rib chiqilgan» belgisi faqat jamoa a’zosi sahifani ochib o‘qiganini bildiradi. Bu davlat yoki tashkilot tomonidan berilgan tasdiq emas. Raqamlarni ishlatishdan oldin asl sahifani o‘zingiz tekshiring.
      </Callout>
      {sources.length === 0 ? (
        <div className="mt-6">
          <EmptyState icon={<BookOpen className="size-6" aria-hidden />} title="Manbalar yo‘q" text="Havola manbasi tekshirilmagan. Admin demoda manba qo‘shish mumkin." />
        </div>
      ) : (
        <ul className="mt-6 grid gap-4 md:grid-cols-2" data-testid="source-list">
          {sources.map((s) => (
            <li key={s.id}>
              <Card className="flex h-full flex-col" data-testid="source-item">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span data-testid="source-status"><Badge tone={s.status === "reviewed" ? "success" : "warning"}>
                    {s.status === "reviewed" ? "Ko‘rib chiqilgan" : "Tekshirilsin"}
                  </Badge></span>
                  <Badge>{s.category}</Badge>
                </div>
                <h2 className="mt-2 leading-snug font-bold">{s.title}</h2>
                <p className="text-sm text-muted">{s.publisher}</p>
                <p className="mt-2 text-sm">{s.note}</p>
                <dl className="mt-3 grid grid-cols-2 gap-2 text-xs text-muted">
                  <div>
                    <dt>E’lon qilingan</dt>
                    <dd className="font-semibold text-ink">{fmtDate(s.publishedAt)}</dd>
                  </div>
                  <div>
                    <dt>Oxirgi tekshiruv</dt>
                    <dd className="font-semibold text-ink">{s.checkedAt ? fmtDate(s.checkedAt) : "tekshirilmagan"}</dd>
                  </div>
                </dl>
                <a href={s.url} target="_blank" rel="noopener noreferrer" className="mt-auto inline-flex min-h-10 items-center gap-1 pt-3 text-sm font-semibold break-all text-primary hover:underline">
                  {s.url} <ExternalLink className="size-3.5 shrink-0" aria-hidden />
                </a>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </Container>
  );
}

export function PrivacyActions() {
  const cases = useCases();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const count = Array.isArray(cases) ? cases.length : 0;
  return (
    <Card>
      <h2 className="text-lg font-bold">Ma’lumotlaringizni boshqarish</h2>
      <p className="mt-1 text-sm text-muted">
        Shu brauzerda hozir <strong data-testid="privacy-count">{count}</strong> ta ish saqlangan.
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <ButtonLink href="/dalillar" variant="outline">
          Eksport / import (Dalillarim)
        </ButtonLink>
        <Button variant="danger" onClick={() => setOpen(true)} disabled={count === 0} data-testid="privacy-wipe">
          <Trash2 className="size-4" aria-hidden /> Barcha dalillarimni o‘chirish
        </Button>
      </div>
      <ConfirmDialog
        open={open}
        onClose={() => setOpen(false)}
        danger
        title="Barcha dalillarni o‘chirasizmi?"
        confirmLabel="Ha, hammasini o‘chirish"
        text={`Shu brauzerdagi ${count} ta ish, barcha dalil fayllari va murojaat qoralamalari butunlay o‘chiriladi. Buni qaytarib bo‘lmaydi.`}
        onConfirm={async () => {
          try {
            await wipeUserData();
            toast("Barcha ishlar va dalil fayllari o‘chirildi.");
          } catch (e) {
            toast(storageMessage(e), "error");
          }
          setOpen(false);
        }}
      />
    </Card>
  );
}

export function FeedbackForm() {
  const toast = useToast();
  const [category, setCategory] = useState<Feedback["category"]>("ux");
  const [message, setMessage] = useState("");
  const [anonymous, setAnonymous] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit() {
    if (message.trim().length < 5) return setError("Fikringizni kamida bir jumla bilan yozing.");
    setBusy(true);
    setError("");
    try {
      const id = newId("fb");
      await db.feedback.add({ id, category, message: sanitizeText(message, 1000).trim(), anonymous, status: "open", replyDraft: "", createdAt: nowIso() });
      await logAudit("feedback", "create", id, `Fikr qo‘shildi (${category})`);
      setMessage("");
      toast("Fikringiz shu brauzerda saqlandi. U serverga yuborilmadi.");
    } catch (e) {
      setError(storageMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card id="fikr" className="scroll-mt-24">
      <h2 className="text-lg font-bold">Fikr bildirish</h2>
      <Callout tone="warning" className="mt-3" title="Bu forma faqat lokal demo">
        Saytda server yo‘q, shuning uchun fikringiz jamoaga avtomatik yetib bormaydi. U faqat shu brauzerda saqlanadi va{" "}
        <Link href="/admin/feedback" className="font-semibold text-primary hover:underline">
          admin demoda
        </Link>{" "}
        ko‘rinadi.
      </Callout>
      <div className="mt-4 grid gap-4 sm:grid-cols-[200px_1fr]">
        <Select label="Turi" value={category} onChange={(e) => setCategory(e.target.value as Feedback["category"])} data-testid="fb-category">
          <option value="ux">Qulaylik (UX)</option>
          <option value="bug">Xatolik</option>
          <option value="feature">Yangi imkoniyat</option>
        </Select>
        <Textarea label="Fikringiz" rows={3} value={message} onChange={(e) => setMessage(e.target.value)} maxLength={1000} error={error} helper="Shaxsiy ma’lumot (telefon, karta) yozmang." data-testid="fb-message" />
      </div>
      <Checkbox checked={anonymous} onChange={(e) => setAnonymous(e.target.checked)} label="Anonim sifatida belgilash" />
      <Button onClick={submit} loading={busy} data-testid="fb-submit">
        Saqlash (lokal)
      </Button>
    </Card>
  );
}
