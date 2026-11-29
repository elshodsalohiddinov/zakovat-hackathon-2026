import Link from "next/link";
import { ArrowRight, Ban, FileText, FolderOpen, Link2, Lock, MessageSquareText, PlayCircle, Receipt, ShieldCheck } from "lucide-react";
import { ButtonLink, Container } from "@/components/ui/basic";
import { HeroIllustration } from "@/components/layout/brand";
import { FaqPreview, HomeScenarios, QuickReceiptCard } from "@/features/home/HomeSections";

const QUICK = [
  { href: "/tekshiruv?tab=chek", title: "Chekni tekshirish", text: "To‘lov cheki ma’lumotini solishtiring", icon: Receipt, tone: "bg-tile-rose-bg text-tile-rose" },
  { href: "/tekshiruv?tab=havola", title: "Havolani tekshirish", text: "Sayt manzili yoki QR-kod", icon: Link2, tone: "bg-tile-violet-bg text-tile-violet" },
  { href: "/tekshiruv?tab=xabar", title: "Xabarni tahlil qilish", text: "SMS, Telegram yoki Instagram", icon: MessageSquareText, tone: "bg-tile-sky-bg text-tile-sky" },
  { href: "/murojaat", title: "Murojaat tayyorlash", text: "Dalillar asosida qoralama va PDF", icon: FileText, tone: "bg-tile-blue-bg text-tile-blue" },
];

const STEPS = [
  { n: "01", title: "Muammoni tanlang", text: "Holatni tanlang yoki chek, havola, xabarni tekshiring.", href: "/holatlar", icon: ShieldCheck },
  { n: "02", title: "Dalillarni tartiblang", text: "Fayl, sana va voqealar bitta ishda — shu qurilmada.", href: "/dalillar/yangi", icon: FolderOpen },
  { n: "03", title: "Murojaatni tayyorlang", text: "Qoralamani tahrirlang va A4 PDF yuklab oling.", href: "/murojaat", icon: FileText },
];

type Persona = "hamma" | "xaridor" | "sotuvchi";

export default async function HomePage({ searchParams }: { searchParams: Promise<{ rol?: string }> }) {
  const { rol } = await searchParams;
  const persona: Persona = rol === "xaridor" || rol === "sotuvchi" ? rol : "hamma";

  return (
    <>
      <section className="hero-bg hero-shell text-white">
        <Container className="relative z-[1] grid items-center gap-6 pt-8 pb-24 sm:pt-10 lg:grid-cols-[52fr_48fr] lg:gap-8 lg:pt-10 lg:pb-28">
          <div className="premium-enter">
            <p className="inline-flex rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold text-primary-soft">Onlayn xaridlar uchun dalillarga asoslangan yordam</p>
            <h1 className="mt-4 text-[clamp(2rem,4.2vw,3.25rem)] leading-[1.08] font-extrabold tracking-tight">
              Onlayn xaridlaringizni <span className="text-gradient">xavfsiz qiling</span>
            </h1>
            <p className="mt-4 max-w-xl text-[16px] leading-relaxed text-white/80">Chek, havola va xabardagi shubhali belgilarni tekshiring, dalillarni yig‘ing va murojaatga tayyorlaning.</p>
            <div className="mt-6 flex flex-wrap gap-2.5">
              <ButtonLink href="/tekshiruv" data-testid="hero-cta-check" className="uiverse-button--glow rounded-full px-5">
                <ShieldCheck className="size-4" aria-hidden /> Tekshirish
              </ButtonLink>
              <Link href="/dalillar/yangi" data-testid="hero-cta-cases" className="uiverse-ghost inline-flex min-h-11 items-center gap-2 rounded-full border border-white/20 bg-white/10 px-5 text-[15px] font-semibold text-white hover:bg-white/20">
                <FolderOpen className="size-4" aria-hidden /> Dalil yig‘ish
              </Link>
              <Link href="/murojaat" data-testid="hero-cta-complaint" className="uiverse-ghost inline-flex min-h-11 items-center gap-2 rounded-full border border-white/20 bg-white/10 px-5 text-[15px] font-semibold text-white hover:bg-white/20">
                <FileText className="size-4" aria-hidden /> Murojaat tayyorlash
              </Link>
            </div>
            <p className="mt-5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-white/70" data-testid="hero-trust">
              <Lock className="size-4" aria-hidden /> Bankdan to‘lov tasdiqlanmaydi <span aria-hidden>•</span> Dalillar qurilmangizda
              <span aria-hidden>•</span>
              <Link href="#qanday-ishlaydi" data-testid="hero-cta-how" className="font-semibold text-white/90 underline-offset-4 hover:underline">
                Qanday ishlaydi?
              </Link>
            </p>
          </div>
          <div className="premium-enter premium-enter-delay-1">
            <HeroIllustration className="hero-visual mx-auto h-auto max-h-[210px] w-full max-w-[560px] sm:max-h-[260px] lg:max-h-[310px]" />
          </div>
        </Container>
      </section>

      <Container className="premium-enter premium-enter-delay-2 relative z-10 -mt-16">
        <nav aria-label="Tezkor amallar" className="uiverse-glass-panel rounded-3xl border border-line p-2">
          <ul className="grid grid-cols-2 gap-1 lg:grid-cols-4">
            {QUICK.map((q, i) => (
              <li key={q.href}>
                <Link
                  href={q.href}
                  data-testid="quick-card"
                  className={`uiverse-action-card group flex h-full items-center gap-3 rounded-2xl border p-3 sm:p-4 ${i === 0 ? "border-primary-line bg-tint/70" : "border-transparent hover:bg-bg"}`}
                >
                  <span className={`uiverse-icon grid size-11 shrink-0 place-items-center rounded-xl sm:size-12 ${q.tone}`}>
                    <q.icon className="size-5 sm:size-6" aria-hidden />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[14px] leading-tight font-bold group-hover:text-primary-dark sm:text-[15px]">{q.title}</span>
                    <span className="mt-0.5 block text-[12.5px] leading-snug text-muted sm:text-[13px]">{q.text}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </Container>

      <Container className="mt-10 grid gap-6 lg:grid-cols-[1.4fr_1fr] lg:items-start">
        <HomeScenarios initialPersona={persona} />
        <QuickReceiptCard />
      </Container>

      <section id="qanday-ishlaydi" className="mt-12 scroll-mt-20" aria-labelledby="how-title">
        <Container>
          <h2 id="how-title" className="text-xl font-bold tracking-tight sm:text-2xl">
            Qanday ishlaydi?
          </h2>
          <ol className="mt-4 grid gap-3 md:grid-cols-3">
            {STEPS.map((s) => (
              <li key={s.n}>
                <Link href={s.href} data-testid="step-link" className="uiverse-step-card flex h-full gap-3 rounded-2xl border border-line bg-surface p-4 shadow-card">
                  <span className="uiverse-icon grid size-11 shrink-0 place-items-center rounded-xl bg-tint text-primary">
                    <s.icon className="size-5" aria-hidden />
                  </span>
                  <span>
                    <span className="text-xs font-bold text-primary">{s.n}</span>
                    <span className="block font-bold">{s.title}</span>
                    <span className="mt-0.5 block text-sm text-muted">{s.text}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ol>
          <div className="uiverse-card mt-3 flex flex-col gap-3 rounded-2xl border border-dashed border-primary-line bg-tint/40 p-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="flex items-start gap-2.5 text-sm">
              <PlayCircle className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
              <span>
                <span className="font-semibold">Namunani sinab ko‘ring:</span> shubhali SMS namunasi tekshiriladi. Hech narsa saqlanmaydi.
              </span>
            </p>
            <ButtonLink href="/tekshiruv?tab=xabar&namuna=1" variant="secondary" size="sm" data-testid="home-try-sample">
              Namunani ochish <ArrowRight className="size-4" aria-hidden />
            </ButtonLink>
          </div>
        </Container>
      </section>

      <section className="mt-12" aria-labelledby="faq-title">
        <Container className="grid gap-6 lg:grid-cols-[1fr_1.5fr]">
          <div>
            <h2 id="faq-title" className="text-xl font-bold tracking-tight sm:text-2xl">
              Ko‘p beriladigan savollar
            </h2>
            <ul className="mt-3 space-y-2 text-sm text-muted" data-testid="home-limits">
              <li className="flex gap-2">
                <Ban className="mt-0.5 size-4 shrink-0 text-danger" aria-hidden /> Bank tasdig‘ini bermaymiz — sayt bank bilan ulanmagan.
              </li>
              <li className="flex gap-2">
                <Ban className="mt-0.5 size-4 shrink-0 text-danger" aria-hidden /> «100% xavfsiz» yoki foiz bermaymiz — faqat izohli belgilar.
              </li>
              <li className="flex gap-2">
                <Ban className="mt-0.5 size-4 shrink-0 text-danger" aria-hidden /> Murojaatni yubormaymiz — PDF ni o‘zingiz topshirasiz.
              </li>
            </ul>
            <Link href="/qollanma" className="mt-3 inline-flex min-h-10 items-center gap-1 text-sm font-semibold text-primary hover:underline" data-testid="home-guide-link">
              Barcha savollar va qo‘llanma <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
          <FaqPreview />
        </Container>
      </section>
    </>
  );
}
