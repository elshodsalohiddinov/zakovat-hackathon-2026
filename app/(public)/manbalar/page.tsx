import type { Metadata } from "next";
import { SourcesPage } from "@/features/content/ContentPages";

export const metadata: Metadata = { title: "Manbalar", description: "Saytda tilga olingan tashqi manbalar va ularning tekshirilganlik holati." };

export default function Page() {
  return <SourcesPage />;
}
