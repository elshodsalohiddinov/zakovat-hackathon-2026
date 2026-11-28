import type { Metadata } from "next";
import { type CheckTab, CheckCenter } from "@/features/checks/CheckCenter";

export const metadata: Metadata = {
  title: "Tekshiruv markazi",
  description: "To‘lov cheki ma’lumotlarini solishtirish, havola va QR ni ochmasdan ko‘rish, shubhali xabardagi belgilarni tushunish. Bank tasdig‘i emas.",
};

const TABS: CheckTab[] = ["chek", "havola", "xabar"];

// searchParams serverda o'qiladi: Suspense fallback almashinuvi (CLS) bo'lmaydi.
export default async function Page({ searchParams }: { searchParams: Promise<{ tab?: string; namuna?: string }> }) {
  const { tab, namuna } = await searchParams;
  const initialTab = TABS.includes(tab as CheckTab) ? (tab as CheckTab) : "chek";
  return <CheckCenter key={initialTab} initialTab={initialTab} sample={namuna === "1" && initialTab === "xabar"} />;
}
