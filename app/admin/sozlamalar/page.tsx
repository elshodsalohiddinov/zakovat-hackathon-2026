import type { Metadata } from "next";
import { SettingsAdmin } from "@/features/admin-catalog/AdminTools";

export const metadata: Metadata = { title: "Sozlamalar" };

export default function Page() {
  return <SettingsAdmin />;
}
