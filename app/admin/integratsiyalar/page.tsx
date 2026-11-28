import type { Metadata } from "next";
import { IntegrationsAdmin } from "@/features/admin-catalog/AdminTools";

export const metadata: Metadata = { title: "Integratsiyalar" };

export default function Page() {
  return <IntegrationsAdmin />;
}
