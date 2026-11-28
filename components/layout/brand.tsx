import Link from "next/link";
import {
  FileText,
  Landmark,
  type LucideIcon,
  MessageCircleWarning,
  PackageSearch,
  PackageX,
  QrCode,
  Receipt,
  ShieldAlert,
  Store,
  TrendingUp,
  Truck,
  Undo2,
} from "lucide-react";
import { cx } from "@/components/ui/basic";

/** Original logo: qalqon ichida hujjat va tasdiq belgisi. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden>
      <defs>
        <linearGradient id="dbx-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#A18BFA" />
          <stop offset="1" stopColor="#7354F5" />
        </linearGradient>
      </defs>
      <path d="M20 3 5 8.5v10.2c0 9 6.2 15.300 15 18.300 8.800-3 15-9.300 15-18.300V8.500L20 3Z" fill="url(#dbx-g)" />
      <rect x="13" y="11.500" width="14" height="17" rx="2.500" fill="#fff" />
      <path d="M16 16.500h8M16 20h5" stroke="#7354F5" strokeWidth="1.800" strokeLinecap="round" />
      <path d="m16.500 24.300 2.300 2.200 4.700-4.700" stroke="#16845C" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Logo({ light, href = "/" }: { light?: boolean; href?: string }) {
  return (
    <Link href={href} className="inline-flex min-h-11 items-center gap-2" aria-label="DalilBox — bosh sahifa">
      <LogoMark className="size-9" />
      <span className={cx("text-[19px] font-extrabold tracking-tight", light ? "text-white" : "text-ink")}>
        Dalil<span className={light ? "text-primary-soft" : "text-primary"}>Box</span>
      </span>
    </Link>
  );
}

const ICONS: Record<string, LucideIcon> = {
  Receipt,
  Store,
  PackageX,
  MessageCircleWarning,
  Landmark,
  QrCode,
  Truck,
  PackageSearch,
  Undo2,
  TrendingUp,
  ShieldAlert,
  FileText,
};

export function ScenarioIcon({ name, className }: { name: string; className?: string }) {
  const Icon = ICONS[name] ?? ShieldAlert;
  return <Icon className={className} aria-hidden />;
}
