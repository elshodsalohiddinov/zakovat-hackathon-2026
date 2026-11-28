import type { Metadata } from "next";
import { CaseList } from "@/features/cases/CaseList";

export const metadata: Metadata = { title: "Dalillarim", description: "Shu qurilmada saqlangan ishlar va dalil fayllari. Ma’lumotlar serverga yuborilmaydi." };

export default function Page() {
  return <CaseList />;
}
