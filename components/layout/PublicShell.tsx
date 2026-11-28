"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { type ReactNode, useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { ButtonLink, Container, cx } from "@/components/ui/basic";
import { Logo } from "@/components/layout/brand";
import { ThemeSwitcher } from "@/components/ui/ThemeSwitcher";

const NAV = [
  { href: "/", label: "Bosh sahifa" },
  { href: "/tekshiruv", label: "Tekshiruv" },
  { href: "/holatlar", label: "Holatlar" },
  { href: "/dalillar", label: "Dalillarim" },
  { href: "/murojaat", label: "Murojaat" },
  { href: "/qollanma", label: "Qo‘llanma" },
];

function isActive(pathname: string, href: string): boolean {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

function Header() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <header className="no-print sticky top-0 z-40 border-b border-line bg-surface/90 backdrop-blur">
      <Container className="flex h-16 items-center justify-between gap-4">
        <Logo />
        <nav aria-label="Asosiy menyu" className="hidden lg:block">
          <ul className="flex items-center gap-1">
            {NAV.map((n) => {
              const active = isActive(pathname, n.href);
              return (
                <li key={n.href}>
                  <Link
                    href={n.href}
                    aria-current={active ? "page" : undefined}
                    className={cx(
                      "inline-flex min-h-10 items-center rounded-lg px-3 text-sm font-semibold transition-colors duration-150",
                      active ? "bg-tint text-primary-dark" : "text-muted hover:bg-bg hover:text-ink",
                    )}
                  >
                    {n.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <div className="flex items-center gap-2">
          <span className="hidden sm:block">
            <ThemeSwitcher testId="theme-header" />
          </span>
          <span className="hidden sm:block">
            <ButtonLink href="/tekshiruv" data-testid="header-cta">
              Tekshiruvni boshlash
            </ButtonLink>
          </span>
          <button
            type="button"
            className="grid size-11 place-items-center rounded-xl border border-line lg:hidden"
            aria-label={open ? "Menyuni yopish" : "Menyuni ochish"}
            aria-expanded={open}
            aria-controls="mobile-menu"
            data-testid="menu-toggle"
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X className="size-5" aria-hidden /> : <Menu className="size-5" aria-hidden />}
          </button>
        </div>
      </Container>
      {open && (
        <div className="lg:hidden">
          <button type="button" aria-label="Menyuni yopish" className="fixed inset-0 top-16 z-40 bg-navy/45" onClick={() => setOpen(false)} />
          <nav id="mobile-menu" data-testid="mobile-menu" aria-label="Mobil menyu" className="absolute inset-x-0 top-16 z-50 animate-fade-in border-b border-line bg-surface shadow-lift">
            <ul className="mx-auto flex max-w-[1220px] flex-col gap-1 p-3">
              {NAV.map((n) => {
                const active = isActive(pathname, n.href);
                return (
                  <li key={n.href}>
                    <Link
                      href={n.href}
                      onClick={() => setOpen(false)}
                      aria-current={active ? "page" : undefined}
                      className={cx("flex min-h-12 items-center rounded-xl px-4 text-[15px] font-semibold", active ? "bg-tint text-primary-dark" : "text-ink hover:bg-bg")}
                    >
                      {n.label}
                    </Link>
                  </li>
                );
              })}
              <li className="pt-2">
                <p className="mb-1.5 px-1 text-xs font-bold text-muted uppercase">Rang rejimi</p>
                <ThemeSwitcher variant="full" testId="theme-mobile" />
              </li>
              <li className="pt-1">
                <ButtonLink href="/tekshiruv" className="w-full" onClick={() => setOpen(false)}>
                  Tekshiruvni boshlash
                </ButtonLink>
              </li>
            </ul>
          </nav>
        </div>
      )}
    </header>
  );
}

const FOOT_LINKS = [
  { href: "/holatlar", label: "10 ta holat" },
  { href: "/qollanma", label: "Qo‘llanma va savollar" },
  { href: "/manbalar", label: "Manbalar" },
  { href: "/maxfiylik", label: "Maxfiylik" },
  { href: "/biz-haqimizda", label: "Biz haqimizda" },
  { href: "/biz-haqimizda#fikr", label: "Fikr bildirish" },
];

function Footer() {
  return (
    <footer className="no-print mt-16 border-t border-line bg-surface">
      <Container className="grid gap-8 py-10 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <Logo />
          <p className="mt-3 max-w-sm text-sm text-muted">
            Onlayn xariddagi shubhali belgilarni tushunish, dalillarni yig‘ish va murojaat qoralamasini tayyorlash uchun vosita. Zakovat Hackaton 2026 uchun yaratilgan MVP.
          </p>
        </div>
        <nav aria-label="Foydali sahifalar">
          <p className="mb-2 text-sm font-bold">Sahifalar</p>
          <ul className="space-y-1">
            {FOOT_LINKS.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="inline-flex min-h-9 items-center text-sm text-muted hover:text-primary hover:underline">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div>
          <p className="mb-2 text-sm font-bold">Cheklovlar</p>
          <ul className="space-y-1.5 text-sm text-muted">
            <li>Bank bilan ulanmagan, to‘lovni tasdiqlamaydi.</li>
            <li>Bank, advokat yoki davlat organi emas.</li>
            <li>Murojaatni avtomatik yubormaydi.</li>
            <li>Ma’lumotlar faqat shu qurilmada saqlanadi.</li>
          </ul>
          <Link href="/admin" className="mt-3 inline-flex min-h-9 items-center text-sm font-semibold text-primary hover:underline">
            Admin demo (faqat shu brauzer)
          </Link>
        </div>
      </Container>
      <div className="border-t border-line py-4 text-center text-xs text-muted">DalilBox · 2026 · Ta’limiy maqsaddagi prototip. Huquqiy yoki moliyaviy maslahat emas.</div>
    </footer>
  );
}

export function PublicShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-surface focus:px-3 focus:py-2 focus:shadow-lift">
        Asosiy mazmunga o‘tish
      </a>
      <Header />
      <main id="main" className="flex-1">
        {children}
      </main>
      <Footer />
    </div>
  );
}
