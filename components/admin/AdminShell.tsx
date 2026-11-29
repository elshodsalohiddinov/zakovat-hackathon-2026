"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { type ReactNode, useEffect, useState } from "react";
import { BookOpen, ChevronDown, ChevronsLeft, ChevronsRight, ExternalLink, FileStack, FlaskConical, History, LayoutDashboard, Library, ListChecks, type LucideIcon, LogOut, Menu, MessagesSquare, Plug, Search, Settings, ShieldAlert, X } from "lucide-react";
import { Badge, cx } from "@/components/ui/basic";
import { LogoMark } from "@/components/layout/brand";
import { PrefsMenu, ThemeSwitcher } from "@/components/ui/ThemeSwitcher";

export const ADMIN_NAV: { href: string; label: string; icon: LucideIcon }[] = [
  { href: "/admin", label: "Boshqaruv paneli", icon: LayoutDashboard },
  { href: "/admin/holatlar", label: "Holatlar", icon: ListChecks },
  { href: "/admin/qoidalar", label: "Qoidalar", icon: ShieldAlert },
  { href: "/admin/test-lab", label: "Test laboratoriyasi", icon: FlaskConical },
  { href: "/admin/shablonlar", label: "Shablonlar", icon: FileStack },
  { href: "/admin/qollanmalar", label: "Qo‘llanmalar", icon: BookOpen },
  { href: "/admin/manbalar", label: "Manbalar", icon: Library },
  { href: "/admin/feedback", label: "Fikrlar", icon: MessagesSquare },
  { href: "/admin/integratsiyalar", label: "Integratsiyalar", icon: Plug },
  { href: "/admin/sozlamalar", label: "Sozlamalar", icon: Settings },
  { href: "/admin/audit", label: "Audit", icon: History },
];

function NavList({ pathname, collapsed, onNavigate }: { pathname: string; collapsed?: boolean; onNavigate?: () => void }) {
  return (
    <ul className="space-y-0.5">
      {ADMIN_NAV.map((n) => {
        const active = n.href === "/admin" ? pathname === "/admin" : pathname.startsWith(n.href);
        return (
          <li key={n.href}>
            <Link
              href={n.href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              title={collapsed ? n.label : undefined}
              className={cx(
                "relative flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold transition-colors duration-150",
                active ? "bg-tint text-primary-dark" : "text-muted hover:bg-bg hover:text-ink",
                collapsed && "justify-center px-0",
              )}
            >
              {active && <span className="absolute inset-y-2 left-0 w-1 rounded-r bg-primary" aria-hidden />}
              <n.icon className="size-5 shrink-0" aria-hidden />
              <span className={collapsed ? "sr-only" : ""}>{n.label}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [jump, setJump] = useState("");
  const [loggingOut, setLoggingOut] = useState(false);
  const current = [...ADMIN_NAV].reverse().find((n) => (n.href === "/admin" ? pathname === "/admin" : pathname.startsWith(n.href))) ?? ADMIN_NAV[0];

  useEffect(() => {
    if (!drawer) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDrawer(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [drawer]);

  function go(value: string) {
    setJump(value);
    const target = ADMIN_NAV.find((n) => n.label.toLowerCase() === value.trim().toLowerCase());
    if (target) {
      setJump("");
      router.push(target.href);
    }
  }

  async function logout() {
    setLoggingOut(true);
    try {
      await fetch("/api/admin/logout", { method: "POST" });
    } finally {
      router.replace("/admin/login");
      router.refresh();
      setLoggingOut(false);
    }
  }

  if (pathname === "/admin/login") return <>{children}</>;

  return (
    <div className="flex min-h-dvh bg-bg">
      <aside className={cx("sticky top-0 hidden h-dvh shrink-0 flex-col border-r border-line bg-surface transition-[width] duration-200 lg:flex", collapsed ? "w-[72px]" : "w-[236px]")}>
        <div className={cx("flex h-16 items-center gap-2 border-b border-line px-4", collapsed && "justify-center px-0")}>
          <LogoMark className="size-8 shrink-0" />
          {!collapsed && (
            <span className="text-[17px] font-extrabold tracking-tight">
              Dalil<span className="text-primary">Box</span> <span className="text-xs font-bold text-muted">admin</span>
            </span>
          )}
        </div>
        <nav aria-label="Admin menyu" className="flex-1 overflow-y-auto p-3">
          <NavList pathname={pathname} collapsed={collapsed} />
        </nav>
        <button type="button" onClick={() => setCollapsed((v) => !v)} aria-label={collapsed ? "Menyuni kengaytirish" : "Menyuni yig‘ish"} className="m-3 flex min-h-11 items-center justify-center gap-2 rounded-xl border border-line text-sm font-semibold text-muted hover:bg-bg">
          {collapsed ? <ChevronsRight className="size-4" aria-hidden /> : <ChevronsLeft className="size-4" aria-hidden />}
          {!collapsed && "Yig‘ish"}
        </button>
      </aside>

      {drawer && (
        <div className="lg:hidden">
          <button type="button" aria-label="Menyuni yopish" className="fixed inset-0 z-40 bg-navy/45" onClick={() => setDrawer(false)} />
          <aside className="fixed inset-y-0 left-0 z-50 flex w-[280px] max-w-[86vw] animate-fade-in flex-col border-r border-line bg-surface" data-testid="admin-drawer">
            <div className="flex h-16 items-center justify-between border-b border-line px-4">
              <span className="text-[17px] font-extrabold">
                Dalil<span className="text-primary">Box</span> admin
              </span>
              <button type="button" aria-label="Menyuni yopish" className="grid size-11 place-items-center rounded-xl hover:bg-bg" onClick={() => setDrawer(false)}>
                <X className="size-5" aria-hidden />
              </button>
            </div>
            <nav aria-label="Admin menyu (mobil)" className="flex-1 overflow-y-auto p-3">
              <NavList pathname={pathname} onNavigate={() => setDrawer(false)} />
            </nav>
            <div className="border-t border-line p-3">
              <p className="mb-1.5 px-1 text-xs font-bold text-muted uppercase">Rang rejimi</p>
              <ThemeSwitcher testId="theme-admin-mobile" />
            </div>
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-line bg-surface/95 px-4 backdrop-blur sm:px-6">
          <button type="button" className="grid size-11 shrink-0 place-items-center rounded-xl border border-line lg:hidden" aria-label="Admin menyuni ochish" aria-expanded={drawer} onClick={() => setDrawer(true)} data-testid="admin-menu-toggle">
            <Menu className="size-5" aria-hidden />
          </button>
          <div className="min-w-0">
            <p className="hidden text-xs text-muted sm:block">Admin / {current.label}</p>
            <p className="truncate font-bold" data-testid="admin-title">
              {current.label}
            </p>
          </div>
          <span data-testid="local-demo-badge">
            <Badge tone="warning">LOCAL DEMO</Badge>
          </span>
          <div className="relative ml-auto hidden w-56 md:block">
            <label htmlFor="admin-jump" className="sr-only">
              Bo‘limga tez o‘tish
            </label>
            <Search className="pointer-events-none absolute top-2.5 left-3 size-4 text-muted" aria-hidden />
            <input id="admin-jump" list="admin-sections" value={jump} onChange={(e) => go(e.target.value)} placeholder="Bo‘limga o‘tish…" className="h-10 w-full rounded-xl border border-line bg-bg pr-3 pl-9 text-sm focus:border-primary focus:outline-none" />
            <datalist id="admin-sections">
              {ADMIN_NAV.map((n) => (
                <option key={n.href} value={n.label} />
              ))}
            </datalist>
          </div>
          <span className="ml-auto hidden shrink-0 sm:block md:ml-0">
            <PrefsMenu testId="prefs-admin" />
          </span>
          <Link href="/" className="ml-auto inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-xl border border-line px-3 text-sm font-semibold hover:bg-bg sm:ml-0" data-testid="admin-view-site">
            <span className="hidden sm:inline">Saytni ko‘rish</span> <ExternalLink className="size-4" aria-hidden />
          </Link>
          <button type="button" onClick={logout} disabled={loggingOut} className="grid size-10 shrink-0 place-items-center rounded-xl border border-line text-muted hover:bg-danger-bg hover:text-danger disabled:opacity-50" aria-label="Admin paneldan chiqish" title="Chiqish" data-testid="admin-logout">
            <LogOut className="size-4" aria-hidden />
          </button>
        </header>
        <details className="group border-b border-warning-line bg-warning-bg px-4 text-[13px] text-ink sm:px-6" data-testid="admin-disclaimer">
          <summary className="flex min-h-10 cursor-pointer list-none items-center gap-2">
            <span className="min-w-0 flex-1 truncate">
              <b>LOCAL DEMO:</b> faqat shu brauzerdagi demo kontent boshqariladi — panel login bilan himoyalangan.
            </span>
            <span className="shrink-0 font-semibold text-warning">Batafsil</span>
            <ChevronDown className="size-4 shrink-0 text-warning transition-transform group-open:rotate-180" aria-hidden />
          </summary>
          <p className="pb-2.5 text-muted">Admin sahifalari server tomondagi sessiya bilan himoyalangan. Boshqarilayotgan demo kontent IndexedDB orqali faqat shu brauzerda saqlanadi; o‘zgarishlar boshqa qurilmalarga ta’sir qilmaydi.</p>
        </details>
        <main id="main" className="min-w-0 flex-1 p-4 sm:p-6">
          <div className="mx-auto max-w-[1280px]">{children}</div>
        </main>
      </div>
    </div>
  );
}
