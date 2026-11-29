"use client";

import { type FormEvent, useState } from "react";
import { Eye, EyeOff, KeyRound, LockKeyhole, UserRound } from "lucide-react";
import { useRouter } from "next/navigation";
import { Button, Callout } from "@/components/ui/basic";
import { Input } from "@/components/ui/form";

export function AdminLoginForm({ initialError = "", nextPath }: { initialError?: string; nextPath: string }) {
  const router = useRouter();
  const [error, setError] = useState(initialError);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);
    const form = new FormData(event.currentTarget);
    try {
      const response = await fetch("/api/admin/login", {
        body: JSON.stringify({ password: form.get("password"), username: form.get("username") }),
        headers: { "Content-Type": "application/json" },
        method: "POST",
      });
      const result = (await response.json().catch(() => null)) as { message?: string } | null;
      if (!response.ok) {
        setError(result?.message ?? "Kirish amalga oshmadi. Qayta urinib ko‘ring.");
        return;
      }
      router.replace(nextPath);
      router.refresh();
    } catch {
      setError("Tarmoq bilan bog‘lanib bo‘lmadi. Qayta urinib ko‘ring.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form action="/api/admin/login" method="post" onSubmit={submit} className="space-y-5" data-testid="admin-login-form">
      <input type="hidden" name="next" value={nextPath} />
      {error && <Callout tone="danger" role="alert">{error}</Callout>}
      <div className="relative">
        <UserRound className="pointer-events-none absolute top-[39px] left-3.5 z-10 size-4 text-muted" aria-hidden />
        <Input id="admin-username" name="username" label="Login" autoComplete="username" className="pl-10" required autoFocus maxLength={128} />
      </div>
      <div className="relative">
        <LockKeyhole className="pointer-events-none absolute top-[39px] left-3.5 z-10 size-4 text-muted" aria-hidden />
        <Input id="admin-password" name="password" label="Parol" type={showPassword ? "text" : "password"} autoComplete="current-password" className="pr-12 pl-10" required maxLength={256} />
        <button type="button" onClick={() => setShowPassword((value) => !value)} className="absolute right-1.5 bottom-0 grid size-11 place-items-center rounded-xl text-muted hover:bg-bg hover:text-ink" aria-label={showPassword ? "Parolni yashirish" : "Parolni ko‘rsatish"}>
          {showPassword ? <EyeOff className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}
        </button>
      </div>
      <Button type="submit" loading={loading} className="w-full" data-testid="admin-login-submit">
        <KeyRound className="size-4" aria-hidden /> Admin panelga kirish
      </Button>
    </form>
  );
}
