"use client";

import { useSyncExternalStore } from "react";
import { type LucideIcon, Monitor, Moon, Sun } from "lucide-react";
import { cx } from "@/components/ui/basic";
import { MODE_LABEL, type ResolvedTheme, SERVER_SNAPSHOT, type ThemeMode, setThemeMode, snapshot, subscribeTheme } from "@/lib/theme";

const MODES: { mode: ThemeMode; icon: LucideIcon }[] = [
  { mode: "system", icon: Monitor },
  { mode: "light", icon: Sun },
  { mode: "dark", icon: Moon },
];

export function useTheme(): { mode: ThemeMode; resolved: ResolvedTheme } {
  const snap = useSyncExternalStore(subscribeTheme, snapshot, () => SERVER_SNAPSHOT);
  const [mode, resolved] = snap.split(":") as [ThemeMode, ResolvedTheme];
  return { mode, resolved };
}

/** Root layout'da: qurilma sozlamasi o'zgarishini kuzatib turadi (avtomatik rejim uchun). */
export function ThemeEffect() {
  useTheme();
  return null;
}

/**
 * Uch rejimli mavzu tanlagich.
 * compact — header uchun faqat ikonkalar; full — sozlamalar va mobil menyu uchun yozuv bilan.
 */
export function ThemeSwitcher({ variant = "compact", className, testId = "theme-switcher" }: { variant?: "compact" | "full"; className?: string; testId?: string }) {
  const { mode, resolved } = useTheme();
  const compact = variant === "compact";
  return (
    <div
      role="radiogroup"
      aria-label="Rang rejimi"
      data-testid={testId}
      className={cx(compact ? "inline-flex gap-0.5 rounded-xl border border-line bg-bg p-0.5" : "grid grid-cols-3 gap-1.5 rounded-2xl border border-line bg-bg p-1.5", className)}
    >
      {MODES.map(({ mode: m, icon: Icon }) => {
        const active = mode === m;
        const label = m === "system" ? `${MODE_LABEL.system} (qurilma sozlamasi: ${resolved === "dark" ? "qorong‘i" : "yorug‘"})` : MODE_LABEL[m];
        return (
          <button
            key={m}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={compact ? label : undefined}
            title={label}
            data-testid={`${testId}-${m}`}
            onClick={() => setThemeMode(m)}
            className={cx(
              "inline-flex items-center justify-center gap-1.5 font-semibold transition-colors duration-150",
              compact ? "size-9 rounded-lg" : "min-h-11 rounded-xl px-2 text-sm",
              active ? "bg-surface text-primary-dark shadow-sm ring-1 ring-line" : "text-muted hover:bg-surface/70 hover:text-ink",
            )}
          >
            <Icon className="size-4 shrink-0" aria-hidden />
            {!compact && <span>{MODE_LABEL[m]}</span>}
          </button>
        );
      })}
    </div>
  );
}
