import type { Metadata } from "next";
import { type ReactNode, Suspense } from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import { Skeleton } from "@/components/ui/basic";

export const metadata: Metadata = { title: { default: "Admin (lokal demo)", template: "%s · Admin · DalilBox" }, robots: { index: false, follow: false } };

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <AdminShell>
      <Suspense fallback={<Skeleton className="h-96" />}>{children}</Suspense>
    </AdminShell>
  );
}
