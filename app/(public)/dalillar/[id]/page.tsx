import type { Metadata } from "next";
import { CaseDetail } from "@/features/cases/CaseDetail";

export const metadata: Metadata = { title: "Ish tafsiloti", robots: { index: false } };

const TABS = ["umumiy", "voqealar", "dalillar", "qaydlar", "checklist"];

// ?tab= va ?tahrir= serverda o'qiladi (Suspense fallback almashinuvisiz).
export default async function Page({ searchParams }: { searchParams: Promise<{ tab?: string; tahrir?: string }> }) {
  const { tab, tahrir } = await searchParams;
  return <CaseDetail initialTab={tab && TABS.includes(tab) ? tab : "umumiy"} startEditing={tahrir === "1"} />;
}
