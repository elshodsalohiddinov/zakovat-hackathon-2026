import type { Metadata } from "next";
import { SourcesAdmin } from "@/features/admin-catalog/CatalogAdmin";

export const metadata: Metadata = { title: "Manbalar" };

export default function Page() {
  return <SourcesAdmin />;
}
