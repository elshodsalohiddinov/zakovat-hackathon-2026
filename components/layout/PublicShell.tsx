"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { BookOpen, FileText, FolderOpen, House, LayoutGrid, type LucideIcon, Menu, ScanSearch, X } from "lucide-react";
import { Container, cx } from "@/components/ui/basic";
import { Logo } from "@/components/layout/brand";
import { PrefsMenu, ThemeSwitcher } from "@/components/ui/ThemeSwitcher";

const NAV: { href: string; label: string; icon: LucideIcon }[] = [
  { href: "/", label: "Bosh sahifa", icon: House },
  { href: "/tekshiruv", label: "Tekshiruv", icon: ScanSearch },
  { href: "/holatlar", label: "Holatlar", icon: LayoutGrid },
  { href: "/murojaat", label: "Murojaat", icon: FileText },
  { href: "/qollanma", label: "Qo‘llanma", icon: BookOpen },
];

function isActive(pathname: string, href: string): boolean {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

function Header() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLElement>(null);

  // Mobil menyu: fokus tuzog'i, Esc, scroll bloki va yopilganda fokusni qaytarish.
  useEffect(() => {
    if (!open) return;
    const panel = panelRef.current;
    const focusables = () => Array.from(panel?.querySelectorAll<HTMLElement>("a,button:not([disabled])") ?? []);
    focusables()[0]?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        return;
      }
      if (e.key !== "Tab") return;
      const items = focusables();
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    const toggle = toggleRef.current;
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      toggle?.focus();
    };
  }, [open]);

  const dalillarActive = isActive(pathname, "/dalillar");

  return (
    <header className="no-print brand-bg sticky top-0 z-40 border-b border-white/10">
      <Container className="flex h-16 items-center justify-between gap-3">
        <Logo light />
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
                      "inline-flex min-h-10 items-center gap-2 rounded-xl px-3 text-sm font-semibold transition-colors duration-150",
                      active ? "bg-primary/25 text-white ring-1 ring-primary-soft/50" : "text-white/75 hover:bg-white/10 hover:text-white",
                    )}
                  >
                    <n.icon className="size-4" aria-hidden />
                    {n.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <div className="flex items-center gap-1.5">
          <div className="hidden sm:block">
            <PrefsMenu dark testId="prefs" />
          </div>
          <Link
            href="/dalillar"
            aria-current={dalillarActive ? "page" : undefined}
            data-testid="header-cases"
            className={cx(
              "hidden min-h-10 items-center gap-2 rounded-xl px-4 text-sm font-semibold text-white transition-colors duration-150 sm:inline-flex",
              dalillarActive ? "bg-primary-hover ring-1 ring-primary-soft" : "bg-primary hover:bg-primary-hover",
            )}
          >
            <FolderOpen className="size-4" aria-hidden />
            Dalillarim
          </Link>
          <button
            ref={toggleRef}
            type="button"
            className="grid size-11 place-items-center rounded-xl text-white hover:bg-white/10 lg:hidden"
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
          <button type="button" aria-label="Menyuni yopish" tabIndex={-1} className="fixed inset-0 top-16 z-40 bg-navy/55" onClick={() => setOpen(false)} />
          <nav
            ref={panelRef}
            id="mobile-menu"
            data-testid="mobile-menu"
            aria-label="Mobil menyu"
            className="absolute inset-x-0 top-16 z-50 max-h-[calc(100dvh-4rem)] animate-fade-in overflow-y-auto border-b border-line bg-surface shadow-lift"
          >
            <ul className="mx-auto grid max-w-[1220px] grid-cols-2 gap-1.5 p-3">
              {[...NAV, { href: "/dalillar", label: "Dalillarim", icon: FolderOpen }].map((n) => {
                const active = isActive(pathname, n.href);
                return (
                  <li key={n.href}>
                    <Link
                      href={n.href}
                      onClick={() => setOpen(false)}
                      aria-current={active ? "page" : undefined}
                      className={cx("flex min-h-12 items-center gap-2.5 rounded-xl px-3 text-[15px] font-semibold", active ? "bg-tint text-primary-dark" : "text-ink hover:bg-bg")}
                    >
                      <n.icon className="size-5 shrink-0" aria-hidden />
                      {n.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
            <div className="mx-auto max-w-[1220px] border-t border-line px-3 pt-3 pb-4">
              <p className="mb-1.5 px-1 text-xs font-bold text-muted uppercase">Rang rejimi</p>
              <ThemeSwitcher testId="theme-mobile" />
              <p className="mt-2 px-1 text-xs text-muted">Til: o‘zbekcha (ruscha tayyorlanmoqda)</p>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}

const FOOT_GROUPS: { title: string; links: { href: string; label: string }[] }[] = [
  {
    title: "Asosiy",
    links: [
      { href: "/tekshiruv", label: "Tekshiruv" },
      { href: "/holatlar", label: "10 ta holat" },
      { href: "/dalillar", label: "Dalillarim" },
      { href: "/murojaat", label: "Murojaat" },
    ],
  },
  {
    title: "Yordam",
    links: [
      { href: "/qollanma", label: "Qo‘llanma" },
      { href: "/manbalar", label: "Manbalar" },
      { href: "/maxfiylik", label: "Maxfiylik" },
      { href: "/biz-haqimizda", label: "Biz haqimizda" },
      { href: "/biz-haqimizda#fikr", label: "Fikr bildirish" },
    ],
  },
];

function Footer() {
  return (
    <footer className="no-print mt-12 border-t border-line bg-surface">
      <Container className="grid grid-cols-2 gap-6 py-8 sm:grid-cols-[1.3fr_1fr_1fr]">
        <div className="col-span-2 sm:col-span-1">
          <Logo />
          <p className="mt-2 max-w-sm text-sm text-muted">Shubhali onlayn xaridni tushunish, dalilni saqlash va murojaatga tayyorlanish uchun MVP. Bank bilan ulanmagan; ma’lumotlar faqat shu qurilmada.</p>
          <Link href="/admin" className="mt-2 inline-flex min-h-9 items-center text-sm font-semibold text-primary hover:underline">
            Admin demo (faqat shu brauzer)
          </Link>
        </div>
        {FOOT_GROUPS.map((g) => (
          <nav key={g.title} aria-label={g.title}>
            <p className="mb-1 text-sm font-bold">{g.title}</p>
            <ul>
              {g.links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="inline-flex min-h-9 items-center text-sm text-muted hover:text-primary hover:underline">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </Container>
      <div className="border-t border-line py-3 text-center text-xs text-muted">DalilBox · Zakovat Hackaton 2026 · Huquqiy yoki moliyaviy maslahat emas</div>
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
