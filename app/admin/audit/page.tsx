import type { Metadata } from "next";
import { AuditAdmin } from "@/features/admin-catalog/AdminTools";

export const metadata: Metadata = { title: "Audit" };

export default function Page() {
  return <AuditAdmin />;
}
