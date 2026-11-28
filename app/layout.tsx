import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";
import { ToastProvider } from "@/components/ui/overlay";
import { ThemeEffect } from "@/components/ui/ThemeSwitcher";
import { SettingsEffect } from "@/features/settings/SettingsEffect";
import { THEME_SCRIPT } from "@/lib/theme";

const inter = Inter({ subsets: ["latin", "latin-ext", "cyrillic"], variable: "--font-inter", display: "swap" });

export const metadata: Metadata = {
  title: { default: "DalilBox — onlayn xarid muammolari uchun dalil va murojaat", template: "%s · DalilBox" },
  description: "Onlayn xaridda shubhali belgilarni tushuning, dalillarni yo‘qotmang va murojaatingizni tartibli tayyorlang. Bank tranzaksiyasini tasdiqlamaydi; dalillar qurilmangizda saqlanadi.",
  applicationName: "DalilBox",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6f7fc" },
    { media: "(prefers-color-scheme: dark)", color: "#0b1020" },
  ],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    // data-theme ni <head> dagi skript sahifa chizilishidan oldin o'zgartiradi — shuning uchun suppressHydrationWarning.
    <html lang="uz" className={inter.variable} data-theme="light" data-theme-mode="system" suppressHydrationWarning>
      <head>
        {/* O'zgarmas skript: faqat localStorage'dagi mavzu tanlovini o'qiydi (foydalanuvchi matni yo'q). */}
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>
        <ToastProvider>
          <ThemeEffect />
          <SettingsEffect />
          {children}
        </ToastProvider>
      </body>
    </html>
  );
}
