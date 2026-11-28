import type { Metadata } from "next";
import { RulesAdmin } from "@/features/admin-catalog/CatalogAdmin";

export const metadata: Metadata = { title: "Qoidalar" };

export default function Page() {
  return <RulesAdmin />;
}
