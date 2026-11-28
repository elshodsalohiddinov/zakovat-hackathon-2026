import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";
import { ToastProvider } from "@/components/ui/overlay";
import { SettingsEffect } from "@/features/settings/SettingsEffect";

const inter = Inter({ subsets: ["latin", "latin-ext", "cyrillic"], variable: "--font-inter", display: "swap" });

export const metadata: Metadata = {
  title: { default: "DalilBox — onlayn xarid muammolari uchun dalil va murojaat", template: "%s · DalilBox" },
  description: "Onlayn xaridda shubhali belgilarni tushuning, dalillarni yo‘qotmang va murojaatingizni tartibli tayyorlang. Bank tranzaksiyasini tasdiqlamaydi; dalillar qurilmangizda saqlanadi.",
  applicationName: "DalilBox",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#10162f" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="uz" className={inter.variable}>
      <body>
        <ToastProvider>
          <SettingsEffect />
          {children}
        </ToastProvider>
      </body>
    </html>
  );
}
