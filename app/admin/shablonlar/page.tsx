import type { Metadata } from "next";
import { TemplatesAdmin } from "@/features/admin-catalog/CatalogAdmin";

export const metadata: Metadata = { title: "Shablonlar" };

export default function Page() {
  return <TemplatesAdmin />;
}
