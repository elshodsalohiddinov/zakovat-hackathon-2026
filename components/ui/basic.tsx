import Link from "next/link";
import type { ButtonHTMLAttributes, ComponentProps, ReactNode } from "react";
import { CircleAlert, CircleCheck, Info, LoaderCircle, TriangleAlert } from "lucide-react";

export function cx(...parts: (string | false | null | undefined)[]): string {
  return parts.filter(Boolean).join(" ");
}

type Variant = "primary" | "secondary" | "outline" | "ghost" | "danger";
type Size = "md" | "sm";

const VARIANT: Record<Variant, string> = {
  primary: "bg-primary text-white hover:bg-primary-hover shadow-sm",
  secondary: "bg-tint text-primary-dark hover:bg-tint-strong",
  outline: "border border-line bg-surface text-ink hover:border-primary-soft hover:bg-tint/40",
  ghost: "text-ink hover:bg-tint/60",
  danger: "bg-danger-solid text-white hover:bg-danger-hover",
};
const SIZE: Record<Size, string> = { md: "min-h-11 px-4 text-[15px]", sm: "min-h-9 px-3 text-sm" };
const BASE =
  "inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-55 select-none";

export function buttonClass(variant: Variant = "primary", size: Size = "md", extra?: string): string {
  return cx(BASE, VARIANT[variant], SIZE[size], extra);
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
}

export function Button({ variant = "primary", size = "md", loading, className, children, disabled, type = "button", ...rest }: ButtonProps) {
  return (
    <button type={type} className={buttonClass(variant, size, className)} disabled={disabled || loading} aria-busy={loading || undefined} {...rest}>
      {loading && <LoaderCircle className="size-4 animate-spin" aria-hidden />}
      {children}
    </button>
  );
}

export function ButtonLink({ variant = "primary", size = "md", className, ...rest }: ComponentProps<typeof Link> & { variant?: Variant; size?: Size }) {
  return <Link className={buttonClass(variant, size, className)} {...rest} />;
}

export function Card({ className, children, pad = true, ...rest }: { className?: string; children: ReactNode; pad?: boolean } & React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cx("rounded-2xl border border-line bg-surface shadow-card", pad && "card-pad", className)} {...rest}>
      {children}
    </div>
  );
}

type Tone = "neutral" | "primary" | "success" | "warning" | "danger";
const TONE: Record<Tone, string> = {
  neutral: "bg-bg text-muted border-line",
  primary: "bg-tint text-primary-dark border-primary-line",
  success: "bg-success-bg text-success border-success-line",
  warning: "bg-warning-bg text-warning border-warning-line",
  danger: "bg-danger-bg text-danger border-danger-line",
};

export function Badge({ tone = "neutral", icon, children, className }: { tone?: Tone; icon?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <span className={cx("inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap", TONE[tone], className)}>
      {icon}
      {children}
    </span>
  );
}

export function DemoBadge({ label = "NAMUNA" }: { label?: string }) {
  return <Badge tone="warning">{label} · haqiqiy emas</Badge>;
}

const CALLOUT_ICON: Record<Tone, ReactNode> = {
  neutral: <Info className="size-5 shrink-0" aria-hidden />,
  primary: <Info className="size-5 shrink-0" aria-hidden />,
  success: <CircleCheck className="size-5 shrink-0" aria-hidden />,
  warning: <TriangleAlert className="size-5 shrink-0" aria-hidden />,
  danger: <CircleAlert className="size-5 shrink-0" aria-hidden />,
};

export function Callout({ tone = "primary", title, children, className, role }: { tone?: Tone; title?: string; children?: ReactNode; className?: string; role?: "alert" | "status" | "note" }) {
  return (
    <div role={role ?? "note"} className={cx("flex gap-3 rounded-xl border p-3.5 text-sm", TONE[tone], className)}>
      {CALLOUT_ICON[tone]}
      <div className="min-w-0 text-ink">
        {title && <p className="font-semibold">{title}</p>}
        {children && <div className={cx(title && "mt-0.5", "text-[13.5px] leading-relaxed")}>{children}</div>}
      </div>
    </div>
  );
}

export function EmptyState({ icon, title, text, action }: { icon?: ReactNode; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-line bg-surface px-6 py-12 text-center">
      {icon && <div className="mb-3 grid size-14 place-items-center rounded-2xl bg-tint text-primary">{icon}</div>}
      <p className="text-lg font-semibold">{title}</p>
      {text && <p className="mt-1 max-w-md text-sm text-muted">{text}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cx("animate-pulse rounded-xl bg-line/70", className)} aria-hidden />;
}

export function PageHeader({ eyebrow, title, text, actions }: { eyebrow?: string; title: string; text?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow && <p className="mb-1 text-xs font-bold tracking-wider text-primary uppercase">{eyebrow}</p>}
        <h1 className="text-[26px] leading-tight font-bold tracking-tight sm:text-[32px]">{title}</h1>
        {text && <p className="mt-2 max-w-2xl text-[15px] text-muted">{text}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Container({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cx("mx-auto w-full max-w-[1220px] px-4 sm:px-6", className)}>{children}</div>;
}

export function Breadcrumbs({ items }: { items: { label: string; href?: string }[] }) {
  return (
    <nav aria-label="Yo‘l" className="mb-4 text-sm text-muted">
      <ol className="flex flex-wrap items-center gap-1.5">
        {items.map((it, i) => (
          <li key={`${it.label}-${i}`} className="flex items-center gap-1.5">
            {i > 0 && <span aria-hidden>/</span>}
            {it.href ? (
              <Link href={it.href} className="hover:text-primary hover:underline">
                {it.label}
              </Link>
            ) : (
              <span aria-current="page" className="font-medium text-ink">
                {it.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
