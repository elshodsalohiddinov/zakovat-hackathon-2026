import type { Metadata } from "next";
import { ScenariosAdmin } from "@/features/admin-catalog/CatalogAdmin";

export const metadata: Metadata = { title: "Holatlar" };

export default function Page() {
  return <ScenariosAdmin />;
}
