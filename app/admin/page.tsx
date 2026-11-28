import type { Metadata } from "next";
import { AdminDashboard } from "@/features/admin-catalog/AdminTools";

export const metadata: Metadata = { title: "Boshqaruv paneli" };

export default function Page() {
  return <AdminDashboard />;
}
