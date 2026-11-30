"use client";

import { type ReactNode, useId, useState } from "react";
import { Loader2, RotateCcw, Sparkles, X } from "lucide-react";
import { Button, cx } from "@/components/ui/basic";
import type { AiStatus } from "@/features/ai/client";

/** AI natijasi yonidagi doimiy belgi: manba aniq ko'rinsin. */
export function AiBadge({ model }: { model?: string }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-tile-violet-bg px-2 py-0.5 text-[11px] font-bold text-tile-violet" data-testid="ai-badge">
      <Sparkles className="size-3" aria-hidden /> Gemini AI taxmini{model ? ` · ${model}` : ""}
    </span>
  );
}

export function AiDisclaimer() {
  return <p className="text-[12px] text-muted">Bu AI taxmini — bank, platforma yoki davlat tasdig‘i emas. Xato bo‘lishi mumkin: har bir maydonni o‘zingiz tekshiring.</p>;
}

/** Rozilik: sukut bo'yicha belgilanmagan; olib tashlansa keyingi so'rovlar to'xtaydi. */
export function AiConsent({ checked, onChange, what, testId = "ai-consent" }: { checked: boolean; onChange: (v: boolean) => void; what: string; testId?: string }) {
  const id = useId();
  return (
    <div className="rounded-xl border border-line bg-bg/60 p-3 text-[13px]">
      <label htmlFor={id} className="flex cursor-pointer items-start gap-2.5">
        <input id={id} type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="mt-0.5 size-5 shrink-0 accent-[var(--color-primary)]" data-testid={testId} />
        <span>
          <b>{what} Google Gemini xizmatiga yuborilishini tushundim va roziman.</b>
        </span>
      </label>
      <details className="mt-1.5 pl-7 text-muted">
        <summary className="cursor-pointer font-semibold text-primary">Nima yuboriladi va qayerga?</summary>
        <ul className="mt-1 list-disc space-y-0.5 pl-4">
          <li>Faqat yuqoridagi ko‘rinishdagi (maskalangan) ma’lumot DalilBox serveri orqali Google Gemini API’ga yuboriladi.</li>
          <li>Bepul Gemini API’da yuborilgan kontent Google xizmatlarini yaxshilash uchun ishlatilishi mumkin. Haqiqiy karta, pasport, parol yoki begona odam ma’lumotini yubormang.</li>
          <li>DalilBox so‘rov matnini yoki rasmni saqlamaydi va logga yozmaydi. Yuborilgan ma’lumotni Google’dan biz o‘chira olmaymiz.</li>
          <li>Rozilikni istalgan vaqtda olib tashlashingiz mumkin — keyingi so‘rovlar yuborilmaydi.</li>
        </ul>
      </details>
    </div>
  );
}

export function AiRunBar({ busy, disabled, onRun, onCancel, label = "AI bilan tahlil qilish", testId = "ai-run" }: { busy: boolean; disabled: boolean; onRun: () => void; onCancel: () => void; label?: string; testId?: string }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button onClick={onRun} disabled={disabled || busy} data-testid={testId} aria-busy={busy}>
        {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Sparkles className="size-4" aria-hidden />}
        {busy ? "AI tahlil qilmoqda…" : label}
      </Button>
      {busy && (
        <Button variant="ghost" onClick={onCancel} data-testid={`${testId}-cancel`}>
          <X className="size-4" aria-hidden /> Bekor qilish
        </Button>
      )}
    </div>
  );
}

export function AiErrorBox({ message, code, onRetry }: { message: string; code: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex flex-wrap items-start gap-2 rounded-xl border border-warning-line bg-warning-bg p-3 text-[13.5px]" data-testid="ai-error" data-code={code}>
      <p className="min-w-0 flex-1">{message}</p>
      {onRetry && !["no_key", "disabled", "invalid_key", "permission", "model_not_found", "forbidden_origin"].includes(code) && (
        <Button size="sm" variant="outline" onClick={onRetry} data-testid="ai-retry">
          <RotateCcw className="size-4" aria-hidden /> Qayta urinish
        </Button>
      )}
    </div>
  );
}

/** AI bo'limi qobig'i: holat (kalit yo'q / o'chirilgan) halol ko'rsatiladi; lokal tekshiruv baribir ishlaydi. */
export function AiSection({ status, title, children, className, testId }: { status: AiStatus | null | undefined; title: string; children: ReactNode; className?: string; testId?: string }) {
  // Ichki qism faqat birinchi ochilganda yaratiladi: yopiq bo'lim rasm dekod qilmaydi va asosiy oqimni band qilmaydi.
  const [opened, setOpened] = useState(false);
  const unavailable = status === null ? "AI holatini aniqlab bo‘lmadi." : status && !status.enabled ? (status.reason === "no_key" ? "Gemini kaliti sozlanmagan — bu bo‘lim faol emas. Lokal tekshiruv to‘liq ishlaydi." : "AI bu muhitda (production) o‘chirilgan. Lokal tekshiruv to‘liq ishlaydi.") : null;
  return (
    <details className={cx("group rounded-2xl border border-tile-violet/30 bg-surface shadow-card", className)} data-testid={testId} onToggle={(e) => e.currentTarget.open && setOpened(true)}>
      <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 px-4 py-2.5" data-testid={testId ? `${testId}-toggle` : undefined}>
        <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-tile-violet-bg text-tile-violet">
          <Sparkles className="size-4" aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[14.5px] font-bold">{title}</span>
          <span className="block text-xs text-muted">Ixtiyoriy · faqat roziligingiz bilan · {status?.enabled ? `model: ${status.model}` : "hozir mavjud emas"}</span>
        </span>
        <span className="text-sm font-semibold text-primary group-open:hidden">AI tekshiruvini ochish</span>
        <span className="hidden text-sm font-semibold text-primary group-open:inline">Yopish</span>
      </summary>
      {opened && (
        <div className="space-y-3 border-t border-line px-4 py-3">
          {unavailable && (
            <p className="rounded-xl bg-bg p-3 text-[13px] text-muted" data-testid="ai-unavailable">
              {unavailable}
            </p>
          )}
          {status?.enabled && <p className="rounded-xl border border-success-line bg-success-bg px-3 py-2 text-[12.5px] text-success">AI tayyor · so‘rov faqat tugmani bosganingizda yuboriladi · DalilBox serverida saqlanmaydi.</p>}
          {children}
        </div>
      )}
    </details>
  );
}
