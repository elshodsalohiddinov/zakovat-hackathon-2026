import Link from "next/link";
import {
  Coins,
  CreditCard,
  FileText,
  Landmark,
  type LucideIcon,
  MessageCircleWarning,
  PackageSearch,
  PackageX,
  QrCode,
  Receipt,
  RefreshCcw,
  Send,
  ShieldAlert,
  Store,
  TrendingUp,
  Truck,
  Undo2,
} from "lucide-react";
import { cx } from "@/components/ui/basic";

/** Original logo: qalqon ichida hujjat va belgi. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden>
      <defs>
        <linearGradient id="dbx-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#A18BFA" />
          <stop offset="1" stopColor="#7150F4" />
        </linearGradient>
      </defs>
      <path d="M20 3 5 8.5v10.2c0 9 6.2 15.3 15 18.3 8.8-3 15-9.3 15-18.3V8.5L20 3Z" fill="url(#dbx-g)" />
      <rect x="13" y="11.5" width="14" height="17" rx="2.5" fill="#fff" />
      <path d="M16 16.5h8M16 20h5" stroke="#7150F4" strokeWidth="1.8" strokeLinecap="round" />
      <path d="m16.5 24.3 2.3 2.2 4.7-4.7" stroke="#16845C" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Logo({ light, href = "/" }: { light?: boolean; href?: string }) {
  return (
    <Link href={href} className="inline-flex min-h-11 shrink-0 items-center gap-2" aria-label="DalilBox — bosh sahifa">
      <LogoMark className="size-8" />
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
  Send,
  Landmark,
  CreditCard,
  QrCode,
  Truck,
  PackageSearch,
  Undo2,
  RefreshCcw,
  TrendingUp,
  Coins,
  ShieldAlert,
  FileText,
};

export type Tone = "rose" | "violet" | "blue" | "sky" | "green" | "orange" | "amber";

const TONE_CLASS: Record<Tone, string> = {
  rose: "bg-tile-rose-bg text-tile-rose",
  violet: "bg-tile-violet-bg text-tile-violet",
  blue: "bg-tile-blue-bg text-tile-blue",
  sky: "bg-tile-sky-bg text-tile-sky",
  green: "bg-tile-green-bg text-tile-green",
  orange: "bg-tile-orange-bg text-tile-orange",
  amber: "bg-tile-amber-bg text-tile-amber",
};

const ICON_TONE: Record<string, Tone> = {
  Receipt: "rose",
  Store: "violet",
  PackageX: "blue",
  MessageCircleWarning: "sky",
  Send: "sky",
  Landmark: "green",
  CreditCard: "green",
  QrCode: "violet",
  Truck: "orange",
  PackageSearch: "blue",
  Undo2: "rose",
  RefreshCcw: "rose",
  TrendingUp: "amber",
  Coins: "amber",
  ShieldAlert: "violet",
  FileText: "blue",
};

export function toneClass(tone: Tone): string {
  return TONE_CLASS[tone];
}

export function ScenarioIcon({ name, className }: { name: string; className?: string }) {
  const Icon = ICONS[name] ?? ShieldAlert;
  return <Icon className={className} aria-hidden />;
}

/** Holat ikonkasi rangli plitkada (maket uslubi). */
export function ScenarioTile({ name, size = "md", className }: { name: string; size?: "sm" | "md" | "lg"; className?: string }) {
  const tone = ICON_TONE[name] ?? "violet";
  const box = size === "lg" ? "size-14 rounded-2xl" : size === "sm" ? "size-9 rounded-lg" : "size-11 rounded-xl";
  const icon = size === "lg" ? "size-7" : size === "sm" ? "size-[18px]" : "size-[22px]";
  return (
    <span className={cx("grid shrink-0 place-items-center", box, TONE_CLASS[tone], className)}>
      <ScenarioIcon name={name} className={icon} />
    </span>
  );
}

/**
 * Bosh sahifa illyustratsiyasi (original SVG, ~5 KB): noutbukda DalilBox qalqoni,
 * lupali chek, QR, savat va jo'natma qutisi. Chekda "tasdiqlandi" belgisi YO'Q — tekshiruv tushunchasi lupa bilan beriladi.
 */
export function HeroIllustration({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 540 330" className={className} aria-hidden role="presentation">
      <defs>
        <radialGradient id="hi-glow" cx="0.5" cy="0.45" r="0.55">
          <stop offset="0" stopColor="#8B6CFF" stopOpacity="0.55" />
          <stop offset="1" stopColor="#8B6CFF" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="hi-screen" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#2A2470" />
          <stop offset="1" stopColor="#151238" />
        </linearGradient>
        <linearGradient id="hi-shield" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#C4B5FD" />
          <stop offset="1" stopColor="#7150F4" />
        </linearGradient>
        <linearGradient id="hi-tile" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#9C82FF" />
          <stop offset="1" stopColor="#6A48EF" />
        </linearGradient>
        <linearGradient id="hi-base" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#E7E9F4" />
          <stop offset="1" stopColor="#B9BED6" />
        </linearGradient>
      </defs>
      <ellipse cx="300" cy="150" rx="250" ry="150" fill="url(#hi-glow)" />
      <path d="M300 24c88 0 160 52 182 124" stroke="#A18BFA" strokeOpacity="0.45" strokeWidth="2" fill="none" />

      {/* Noutbuk */}
      <g>
        <rect x="170" y="62" width="270" height="176" rx="16" fill="#0E0C2B" />
        <rect x="180" y="72" width="250" height="156" rx="10" fill="url(#hi-screen)" />
        <path d="M305 98 278 108v20c0 18 12 30 27 36 15-6 27-18 27-36v-20l-27-10Z" fill="url(#hi-shield)" />
        <path d="m293 130 8 8 15-16" stroke="#fff" strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <text x="305" y="196" textAnchor="middle" fill="#fff" fontSize="21" fontWeight="800" fontFamily="inherit" fontStyle="italic">
          DalilBox
        </text>
        <path d="M140 244h330l-18 22H158l-18-22Z" fill="url(#hi-base)" />
        <rect x="278" y="244" width="54" height="6" rx="3" fill="#9EA4C2" />
      </g>

      {/* Chek va lupa */}
      <g transform="rotate(-9 108 120)">
        <rect x="52" y="36" width="122" height="156" rx="12" fill="#fff" />
        <rect x="68" y="56" width="58" height="8" rx="4" fill="#C9C2F5" />
        <rect x="68" y="76" width="88" height="6" rx="3" fill="#E3E6F1" />
        <rect x="68" y="92" width="76" height="6" rx="3" fill="#E3E6F1" />
        <rect x="68" y="108" width="88" height="6" rx="3" fill="#E3E6F1" />
        <rect x="68" y="124" width="60" height="6" rx="3" fill="#E3E6F1" />
        <rect x="68" y="150" width="50" height="10" rx="5" fill="#D9D2FB" />
        <circle cx="148" cy="164" r="22" fill="#fff" stroke="#7150F4" strokeWidth="6" />
        <path d="m164 180 16 16" stroke="#7150F4" strokeWidth="8" strokeLinecap="round" />
      </g>

      {/* QR plitka */}
      <g transform="translate(58 212)">
        <rect width="86" height="86" rx="16" fill="#fff" />
        <g fill="#111632">
          <rect x="14" y="14" width="22" height="22" rx="3" />
          <rect x="50" y="14" width="22" height="22" rx="3" />
          <rect x="14" y="50" width="22" height="22" rx="3" />
          <rect x="50" y="50" width="8" height="8" />
          <rect x="62" y="50" width="10" height="6" />
          <rect x="50" y="62" width="6" height="10" />
          <rect x="60" y="62" width="12" height="10" />
        </g>
        <g fill="#fff">
          <rect x="19" y="19" width="12" height="12" rx="2" />
          <rect x="55" y="19" width="12" height="12" rx="2" />
          <rect x="19" y="55" width="12" height="12" rx="2" />
        </g>
        <g fill="#111632">
          <rect x="22" y="22" width="6" height="6" />
          <rect x="58" y="22" width="6" height="6" />
          <rect x="22" y="58" width="6" height="6" />
        </g>
      </g>

      {/* Savat plitka */}
      <g transform="translate(452 50) rotate(8)">
        <rect width="74" height="74" rx="18" fill="url(#hi-tile)" />
        <path d="M18 24h6l6 24h24l5-16H28" stroke="#fff" strokeWidth="4.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="33" cy="56" r="4" fill="#fff" />
        <circle cx="51" cy="56" r="4" fill="#fff" />
      </g>

      {/* Jo'natma qutisi */}
      <g transform="translate(424 196)">
        <path d="M0 26 46 4l46 22-46 22L0 26Z" fill="#E9C79B" />
        <path d="M0 26v46l46 24V48L0 26Z" fill="#D2A673" />
        <path d="M92 26v46L46 96V48l46-22Z" fill="#BE8F5A" />
        <path d="m23 15 46 22v14" stroke="#F4DDBD" strokeWidth="6" fill="none" />
      </g>
    </svg>
  );
}
