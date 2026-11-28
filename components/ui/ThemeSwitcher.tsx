"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { Check, ChevronDown, Globe, type LucideIcon, Monitor, Moon, Sun } from "lucide-react";
import { cx } from "@/components/ui/basic";
import { MODE_LABEL, type ResolvedTheme, SERVER_SNAPSHOT, type ThemeMode, setThemeMode, snapshot, subscribeTheme } from "@/lib/theme";

const MODES: { mode: ThemeMode; icon: LucideIcon; label: string }[] = [
  { mode: "system", icon: Monitor, label: "Tizim" },
  { mode: "light", icon: Sun, label: MODE_LABEL.light },
  { mode: "dark", icon: Moon, label: MODE_LABEL.dark },
];

export function useTheme(): { mode: ThemeMode; resolved: ResolvedTheme } {
  const snap = useSyncExternalStore(subscribeTheme, snapshot, () => SERVER_SNAPSHOT);
  const [mode, resolved] = snap.split(":") as [ThemeMode, ResolvedTheme];
  return { mode, resolved };
}

/** Root layout'da: qurilma sozlamasi o'zgarishini kuzatib turadi (tizim rejimi uchun). */
export function ThemeEffect() {
  useTheme();
  return null;
}

/** To'liq (yozuvli) uch rejimli tanlagich — sozlamalar sahifasi va mobil menyu uchun. */
export function ThemeSwitcher({ className, testId = "theme-switcher" }: { className?: string; testId?: string }) {
  const { mode, resolved } = useTheme();
  return (
    <div role="radiogroup" aria-label="Rang rejimi" data-testid={testId} className={cx("grid grid-cols-3 gap-1.5 rounded-2xl border border-line bg-bg p-1.5", className)}>
      {MODES.map(({ mode: m, icon: Icon, label }) => {
        const active = mode === m;
        return (
          <button
            key={m}
            type="button"
            role="radio"
            aria-checked={active}
            title={m === "system" ? `Qurilma sozlamasi: ${resolved === "dark" ? "qorong‘i" : "yorug‘"}` : label}
            data-testid={`${testId}-${m}`}
            onClick={() => setThemeMode(m)}
            className={cx(
              "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl px-2 text-sm font-semibold transition-colors duration-150",
              active ? "bg-surface text-primary-dark shadow-sm ring-1 ring-line" : "text-muted hover:bg-surface/70 hover:text-ink",
            )}
          >
            <Icon className="size-4 shrink-0" aria-hidden />
            <span>{label}</span>
          </button>
        );
      })}
    </div>
  );
}

/**
 * Header'dagi bitta «UZ» menyusi: til va rang rejimi.
 * Hozircha faqat o'zbekcha mavjud — ruscha halol tarzda «tayyorlanmoqda» deb o'chirilgan.
 */
export function PrefsMenu({ testId = "prefs", dark }: { testId?: string; dark?: boolean }) {
  const { mode, resolved } = useTheme();
  const [open, setOpen] = useState(false);
  const btnRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const panelId = useId();

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!panelRef.current?.contains(e.target as Node) && !btnRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        btnRef.current?.focus();
      }
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    panelRef.current?.querySelector<HTMLButtonElement>("[aria-checked='true']")?.focus();
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const ThemeIcon = mode === "system" ? Monitor : resolved === "dark" ? Moon : Sun;

  return (
    <div className="relative">
      <button
        ref={btnRef}
        type="button"
        aria-haspopup="true"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={`Til va rang rejimi: o‘zbekcha, ${mode === "system" ? "tizim" : MODE_LABEL[mode].toLowerCase()}`}
        data-testid={`${testId}-toggle`}
        onClick={() => setOpen((v) => !v)}
        className={cx(
          "inline-flex min-h-11 items-center gap-1.5 rounded-xl px-3 text-sm font-semibold transition-colors duration-150",
          dark ? "text-white/90 hover:bg-white/10" : "border border-line text-ink hover:bg-bg",
        )}
      >
        <ThemeIcon className="size-4" aria-hidden />
        UZ
        <ChevronDown className={cx("size-4 transition-transform", open && "rotate-180")} aria-hidden />
      </button>
      {open && (
        <div
          ref={panelRef}
          id={panelId}
          data-testid={`${testId}-panel`}
          className="absolute right-0 z-50 mt-2 w-64 animate-fade-in rounded-2xl border border-line bg-surface p-2 text-ink shadow-lift"
        >
          <p className="px-2 pt-1 pb-1.5 text-xs font-bold text-muted uppercase">Til</p>
          <div className="flex min-h-10 items-center justify-between rounded-lg bg-tint px-2.5 text-sm font-semibold text-primary-dark">
            <span className="inline-flex items-center gap-2">
              <Globe className="size-4" aria-hidden /> O‘zbekcha
            </span>
            <Check className="size-4" aria-hidden />
          </div>
          <div className="flex min-h-10 items-center justify-between px-2.5 text-sm text-muted" aria-disabled="true">
            <span>Русский</span>
            <span className="text-xs">tayyorlanmoqda</span>
          </div>
          <p className="px-2 pt-3 pb-1.5 text-xs font-bold text-muted uppercase" id={`${panelId}-theme`}>
            Rang rejimi
          </p>
          <div role="radiogroup" aria-labelledby={`${panelId}-theme`} className="space-y-0.5">
            {MODES.map(({ mode: m, icon: Icon, label }) => (
              <button
                key={m}
                type="button"
                role="radio"
                aria-checked={mode === m}
                data-testid={`${testId}-${m}`}
                onClick={() => {
                  setThemeMode(m);
                  setOpen(false);
                  btnRef.current?.focus();
                }}
                className={cx("flex min-h-10 w-full items-center justify-between rounded-lg px-2.5 text-left text-sm font-semibold", mode === m ? "bg-tint text-primary-dark" : "hover:bg-bg")}
              >
                <span className="inline-flex items-center gap-2">
                  <Icon className="size-4" aria-hidden />
                  {label}
                  {m === "system" && <span className="text-xs font-normal text-muted">({resolved === "dark" ? "hozir qorong‘i" : "hozir yorug‘"})</span>}
                </span>
                {mode === m && <Check className="size-4" aria-hidden />}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
