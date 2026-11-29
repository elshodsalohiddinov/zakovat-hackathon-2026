import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { AdminLoginForm } from "@/components/admin/AdminLoginForm";
import { LogoMark } from "@/components/layout/brand";
import { Card } from "@/components/ui/basic";

export const metadata: Metadata = { title: "Admin kirish" };

function safeNext(value: string | string[] | undefined): string {
  if (typeof value !== "string" || !value.startsWith("/admin") || value.startsWith("/admin/login") || value.startsWith("//")) return "/admin";
  return value;
}

const ERROR_MESSAGES: Record<string, string> = {
  config: "Admin kirishi hali sozlanmagan.",
  credentials: "Login yoki parol noto‘g‘ri.",
  forbidden: "So‘rov rad etildi.",
  rate: "Juda ko‘p urinish. 15 daqiqadan keyin qayta urinib ko‘ring.",
};

export default async function AdminLoginPage({ searchParams }: { searchParams: Promise<{ error?: string | string[]; next?: string | string[] }> }) {
  const params = await searchParams;
  const nextPath = safeNext(params.next);
  const initialError = typeof params.error === "string" ? ERROR_MESSAGES[params.error] ?? "" : "";
  return (
    <main className="relative grid min-h-dvh place-items-center overflow-hidden bg-bg px-4 py-10">
      <div className="pointer-events-none absolute -top-36 -left-28 size-96 rounded-full bg-primary/10 blur-3xl" aria-hidden />
      <div className="pointer-events-none absolute -right-32 -bottom-40 size-[28rem] rounded-full bg-info/10 blur-3xl" aria-hidden />
      <div className="relative w-full max-w-md animate-fade-in">
        <Link href="/" className="mb-5 inline-flex min-h-11 items-center gap-2 rounded-xl px-2 text-sm font-semibold text-muted hover:bg-surface hover:text-ink">
          <ArrowLeft className="size-4" aria-hidden /> Saytga qaytish
        </Link>
        <Card className="overflow-hidden" pad={false}>
          <div className="border-b border-line bg-gradient-to-br from-tint to-surface px-6 py-7 sm:px-8">
            <div className="mb-5 flex items-center gap-3">
              <LogoMark className="size-11" />
              <div className="text-xl font-extrabold tracking-tight">Dalil<span className="text-primary">Box</span></div>
            </div>
            <div className="mb-2 flex items-center gap-2 text-primary-dark">
              <ShieldCheck className="size-5" aria-hidden />
              <span className="text-sm font-bold uppercase tracking-wider">Himoyalangan hudud</span>
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight">Admin panelga kirish</h1>
            <p className="mt-2 text-sm leading-6 text-muted">Davom etish uchun admin login va parolini kiriting.</p>
          </div>
          <div className="px-6 py-7 sm:px-8">
            <AdminLoginForm initialError={initialError} nextPath={nextPath} />
            <p className="mt-5 text-center text-xs leading-5 text-muted">Sessiya 8 soat amal qiladi. Parol brauzerda saqlanmaydi.</p>
          </div>
        </Card>
      </div>
    </main>
  );
}
