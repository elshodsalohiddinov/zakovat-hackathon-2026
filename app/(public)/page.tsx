import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, Ban, FileDown, FolderPlus, Link2, Lock, MessageSquareText, Receipt, ShieldCheck } from "lucide-react";
import { ButtonLink, Card, Container, Skeleton } from "@/components/ui/basic";
import { FaqPreview, HomeScenarios } from "@/features/home/HomeSections";

const QUICK = [
  { href: "/tekshiruv?tab=chek", title: "Chekdagi ma’lumotlarni solishtirish", text: "Chek va bank ilovasidagi kirimni yonma-yon qo‘ying.", icon: Receipt },
  { href: "/tekshiruv?tab=xabar", title: "Shubhali xabarni tushunish", text: "Kod so‘rash, shoshiltirish kabi belgilarni ko‘ring.", icon: MessageSquareText },
  { href: "/tekshiruv?tab=havola", title: "QR / havolani ko‘rish", text: "Manzilni ochmasdan turib tahlil qiling.", icon: Link2 },
  { href: "/dalillar/yangi", title: "Yangi dalil yig‘ish", text: "Voqea, sanalar va fayllarni bir joyga to‘plang.", icon: FolderPlus },
];

const STEPS = [
  { n: "01", title: "Vaziyatni kiriting", text: "Holatni tanlang va o‘zingiz bilgan faktlarni yozing.", href: "/holatlar", cta: "Holatni tanlash" },
  { n: "02", title: "Dalillarni jamlang", text: "Skrinshot, chek va yozishmalarni sanasi bilan qo‘shing.", href: "/dalillar/yangi", cta: "Ish ochish" },
  { n: "03", title: "Murojaat qoralamasini yuklang", text: "Tayyor matnni tahrirlang va PDF ko‘rinishida oling.", href: "/murojaat", cta: "Murojaat tayyorlash" },
];

const NOT = [
  { title: "Bank tasdig‘ini bermaymiz", text: "Sayt bank bilan ulanmagan. Pul tushganini faqat bankingizning rasmiy ilovasi ko‘rsatadi." },
  { title: "«100% xavfsiz» demaymiz", text: "Natija — matndagi belgilar ro‘yxati. Bu firibgarlik ehtimoli foizi emas." },
  { title: "Davlatga ariza yubormaymiz", text: "Biz faqat qoralama va PDF tayyorlaymiz. Uni kimga yuborishni o‘zingiz hal qilasiz." },
];

function HeroArt() {
  return (
    <div className="relative mx-auto h-[330px] w-full max-w-[440px] overflow-hidden select-none sm:overflow-visible" aria-hidden>
      <div className="absolute top-2 left-2 w-[56%] rotate-[-4deg] rounded-2xl border border-line bg-surface p-4 shadow-lift">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold tracking-wider text-muted">TO‘LOV CHEKI</span>
          <span className="rounded-full bg-warning-bg px-2 py-0.5 text-[10px] font-bold text-warning">NAMUNA</span>
        </div>
        <div className="mt-3 h-2.5 w-3/4 rounded bg-line" />
        <div className="mt-2 h-2.5 w-1/2 rounded bg-line" />
        <div className="mt-4 flex items-end justify-between">
          <div className="h-6 w-24 rounded bg-tint" />
          <div className="h-2.5 w-12 rounded bg-line" />
        </div>
        <div className="mt-3 rounded-lg bg-warning-bg px-2 py-1.5 text-[11px] font-semibold text-warning">Kirim bank ilovasida tekshirilmagan</div>
      </div>
      <div className="absolute top-24 right-0 z-10 w-[46%] rotate-[3deg] rounded-2xl border border-white/20 bg-indigo/80 p-4 text-white shadow-lift backdrop-blur">
        <p className="text-[11px] font-bold tracking-wider text-primary-soft">VOQEALAR</p>
        <ul className="mt-3 space-y-3 border-l border-white/25 pl-3">
          {["Buyurtma berildi", "To‘lov qilindi", "Mahsulot kelmadi"].map((t, i) => (
            <li key={t} className="relative text-[12px]">
              <span className={`absolute top-1 -left-[17px] size-2 rounded-full ${i === 2 ? "bg-[#f3a6b2]" : "bg-primary-soft"}`} />
              {t}
            </li>
          ))}
        </ul>
      </div>
      <div className="absolute bottom-3 left-4 z-20 flex w-[62%] items-center gap-3 rounded-2xl border border-line bg-surface p-3.5 shadow-lift">
        <span className="grid size-11 place-items-center rounded-xl bg-danger-bg text-danger">
          <FileDown className="size-5" />
        </span>
        <div className="min-w-0">
          <p className="text-[13px] font-bold text-ink">Murojaat qoralamasi.pdf</p>
          <p className="text-[11px] text-muted">A4 · o‘zingiz tahrirlaysiz</p>
        </div>
      </div>
      <div className="absolute right-4 bottom-4 z-20 grid size-16 sm:size-20 place-items-center rounded-3xl bg-gradient-to-br from-primary-soft to-primary text-white shadow-lift">
        <ShieldCheck className="size-10" />
      </div>
    </div>
  );
}

export default function HomePage() {
  return (
    <>
      <section className="hero-bg text-white">
        <Container className="grid items-center gap-10 py-12 sm:py-16 lg:grid-cols-[55fr_45fr] lg:py-20">
          <div className="animate-fade-up">
            <p className="inline-flex rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-semibold text-primary-soft">Onlayn savdoda dalillarga asoslangan yordam</p>
            <h1 className="mt-4 text-[32px] leading-[1.12] font-extrabold tracking-tight sm:text-[44px] lg:text-[52px]">Onlayn xarid muammolarini tartibli hal qiling</h1>
            <p className="mt-4 max-w-xl text-[16px] leading-relaxed text-white/80">Chek, xabar va buyurtma ma’lumotlarini jamlang. Shubhali belgilarni tushuning. Murojaat qoralamasini tayyorlang.</p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <ButtonLink href="/tekshiruv" data-testid="hero-cta-check" className="!bg-white !text-indigo hover:!bg-white/90">
                Tekshiruvni boshlash <ArrowRight className="size-4" aria-hidden />
              </ButtonLink>
              <ButtonLink href="/dalillar" data-testid="hero-cta-cases" className="border border-white/30 !bg-white/10 !text-white hover:!bg-white/20">
                Dalillarim
              </ButtonLink>
              <Link href="#qanday-ishlaydi" data-testid="hero-cta-how" className="inline-flex min-h-11 items-center px-2 text-[15px] font-semibold text-white/85 underline-offset-4 hover:underline">
                Qanday ishlaydi?
              </Link>
            </div>
            <p className="mt-6 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-white/70" data-testid="hero-trust">
              <Lock className="size-4" aria-hidden /> Bank tranzaksiyasini tasdiqlamaydi <span aria-hidden>•</span> Dalillar qurilmangizda
            </p>
          </div>
          <div className="animate-fade-up [animation-delay:120ms]">
            <HeroArt />
          </div>
        </Container>
      </section>

      <Container className="-mt-8">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {QUICK.map((q) => (
            <Link
              key={q.href}
              href={q.href}
              data-testid="quick-card"
              className="card-pad group rounded-2xl border border-line bg-surface shadow-card transition duration-150 hover:-translate-y-0.5 hover:border-primary-soft hover:shadow-lift"
            >
              <span className="grid size-11 place-items-center rounded-xl bg-tint text-primary">
                <q.icon className="size-5" aria-hidden />
              </span>
              <p className="mt-3 leading-snug font-bold group-hover:text-primary-dark">{q.title}</p>
              <p className="mt-1 text-sm text-muted">{q.text}</p>
            </Link>
          ))}
        </div>
      </Container>

      <Container className="mt-14">
        <Suspense fallback={<Skeleton className="h-72" />}>
          <HomeScenarios />
        </Suspense>
      </Container>

      <section id="qanday-ishlaydi" className="mt-16 scroll-mt-20">
        <Container>
          <h2 className="text-[24px] font-bold tracking-tight sm:text-[30px]">Qanday ishlaydi?</h2>
          <div className="mt-5 grid gap-4 md:grid-cols-3">
            {STEPS.map((s) => (
              <Card key={s.n} className="relative overflow-hidden">
                <span className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-primary to-primary-soft" aria-hidden />
                <p className="text-3xl font-extrabold text-primary-soft">{s.n}</p>
                <p className="mt-2 text-lg font-bold">{s.title}</p>
                <p className="mt-1 text-sm text-muted">{s.text}</p>
                <Link href={s.href} className="mt-3 inline-flex min-h-9 items-center gap-1 text-sm font-semibold text-primary hover:underline" data-testid="step-link">
                  {s.cta} <ArrowRight className="size-4" aria-hidden />
                </Link>
              </Card>
            ))}
          </div>
        </Container>
      </section>

      <section className="mt-16">
        <Container>
          <h2 className="text-[24px] font-bold tracking-tight sm:text-[30px]">Biz nimalarni qilmaymiz?</h2>
          <p className="mt-1 text-[15px] text-muted">Halol bo‘lish uchun cheklovlarni oldindan aytamiz.</p>
          <div className="mt-5 grid gap-4 md:grid-cols-3" data-testid="home-limits">
            {NOT.map((n) => (
              <Card key={n.title}>
                <Ban className="size-6 text-danger" aria-hidden />
                <p className="mt-2 font-bold">{n.title}</p>
                <p className="mt-1 text-sm text-muted">{n.text}</p>
              </Card>
            ))}
          </div>
        </Container>
      </section>

      <section className="mt-16">
        <Container className="grid gap-6 lg:grid-cols-[1fr_1.4fr]">
          <div>
            <h2 className="text-[24px] font-bold tracking-tight sm:text-[30px]">Ko‘p beriladigan savollar</h2>
            <p className="mt-1 text-[15px] text-muted">Qolgan savollar va qo‘llanmalar alohida sahifada.</p>
            <ButtonLink href="/qollanma" variant="outline" className="mt-4" data-testid="home-guide-link">
              Qo‘llanmaga o‘tish
            </ButtonLink>
          </div>
          <FaqPreview />
        </Container>
      </section>
    </>
  );
}
