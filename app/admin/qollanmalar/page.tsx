import type { Metadata } from "next";
import { GuidesAdmin } from "@/features/admin-catalog/CatalogAdmin";

export const metadata: Metadata = { title: "Qo‘llanmalar" };

export default function Page() {
  return <GuidesAdmin />;
}
