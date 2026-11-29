"use client";

import { type ReactNode, createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { CircleAlert, CircleCheck, Info, X } from "lucide-react";
import { Button, cx } from "@/components/ui/basic";

interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
  wide?: boolean;
  testId?: string;
}

/** Native <dialog>: fokusni ushlab turadi, Esc bilan yopiladi. */
export function Dialog({ open, onClose, title, children, footer, wide, testId }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const openRef = useRef(open);
  useEffect(() => {
    openRef.current = open;
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      data-testid={testId}
      aria-label={title}
      onClose={() => {
        // Ota komponent open=false qilib yopganda qayta chaqirilmasin (ikki bosqichli tasdiqni buzmasligi uchun).
        if (openRef.current) onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
      className={cx("premium-enter m-auto max-h-[92dvh] w-[calc(100vw-1.5rem)] overflow-hidden rounded-2xl border border-line bg-surface p-0 text-ink shadow-lift", wide ? "max-w-3xl" : "max-w-lg")}
    >
      {open && (
        <div className="flex max-h-[92dvh] flex-col">
          <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3.5">
            <h2 className="text-lg font-bold">{title}</h2>
            <button type="button" onClick={onClose} aria-label="Yopish" className="uiverse-button grid size-10 place-items-center rounded-lg text-muted hover:bg-bg">
              <X className="size-5" aria-hidden />
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">{children}</div>
          {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-line bg-bg/60 px-5 py-3">{footer}</div>}
        </div>
      )}
    </dialog>
  );
}

interface ConfirmProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;
  title: string;
  text: ReactNode;
  confirmLabel?: string;
  danger?: boolean;
  /** Berilsa, tasdiqlash tugmasi foydalanuvchi aynan shu so'zni yozmaguncha o'chiq turadi. */
  requireText?: string;
}

export function ConfirmDialog({ open, onClose, onConfirm, title, text, confirmLabel = "Tasdiqlash", danger, requireText }: ConfirmProps) {
  const [busy, setBusy] = useState(false);
  const [typed, setTyped] = useState("");
  const norm = (v: string) => v.trim().toUpperCase().replace(/[‘’ʻʼ`']/g, "'");
  const locked = Boolean(requireText) && norm(typed) !== norm(requireText ?? "");
  const close = () => {
    setTyped("");
    onClose();
  };
  return (
    <Dialog
      open={open}
      onClose={close}
      title={title}
      testId="confirm-dialog"
      footer={
        <>
          <Button variant="outline" onClick={close}>
            Bekor qilish
          </Button>
          <Button
            variant={danger ? "danger" : "primary"}
            loading={busy}
            disabled={locked}
            data-testid="confirm-ok"
            onClick={async () => {
              setBusy(true);
              try {
                await onConfirm();
                setTyped("");
              } finally {
                setBusy(false);
              }
            }}
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className="text-[15px] leading-relaxed">{text}</div>
      {requireText && (
        <label className="mt-4 block text-sm">
          <span className="font-semibold">
            Tasdiqlash uchun <span className="rounded bg-danger-bg px-1.5 py-0.5 font-mono text-danger">{requireText}</span> deb yozing
          </span>
          <input
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            autoComplete="off"
            spellCheck={false}
            className="uiverse-control mt-1.5 h-11 w-full rounded-xl border border-line bg-bg px-3 font-mono text-[15px] focus:border-danger focus:outline-none"
            data-testid="confirm-text"
          />
        </label>
      )}
    </Dialog>
  );
}

type ToastKind = "success" | "error" | "info";
interface ToastItem {
  id: number;
  kind: ToastKind;
  text: string;
}

const ToastContext = createContext<(text: string, kind?: ToastKind) => void>(() => {});

export function useToast() {
  return useContext(ToastContext);
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const counter = useRef(0);
  const push = useCallback((text: string, kind: ToastKind = "success") => {
    counter.current += 1;
    const id = counter.current;
    setItems((prev) => [...prev.slice(-2), { id, kind, text }]);
    setTimeout(() => setItems((prev) => prev.filter((t) => t.id !== id)), kind === "error" ? 7000 : 4000);
  }, []);
  const value = useMemo(() => push, [push]);
  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="no-print pointer-events-none fixed inset-x-0 bottom-4 z-[60] flex flex-col items-center gap-2 px-4" aria-live="polite" role="status">
        {items.map((t) => (
          <div
            key={t.id}
            data-testid="toast"
            className={cx(
              "pointer-events-auto flex max-w-md animate-premium-in items-start gap-2.5 rounded-xl border px-4 py-3 text-sm font-medium shadow-lift",
              t.kind === "success" && "border-success-line bg-success-bg text-success",
              t.kind === "error" && "border-danger-line bg-danger-bg text-danger",
              t.kind === "info" && "border-line bg-surface text-ink",
            )}
          >
            {t.kind === "success" ? <CircleCheck className="size-5 shrink-0" aria-hidden /> : t.kind === "error" ? <CircleAlert className="size-5 shrink-0" aria-hidden /> : <Info className="size-5 shrink-0" aria-hidden />}
            <span className="text-ink">{t.text}</span>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export interface TabDef {
  id: string;
  label: string;
  icon?: ReactNode;
  count?: number;
}

export function Tabs({ tabs, active, onChange, label }: { tabs: TabDef[]; active: string; onChange: (id: string) => void; label: string }) {
  return (
    <div role="tablist" aria-label={label} className="flex gap-1 overflow-x-auto rounded-2xl border border-line bg-surface p-1.5">
      {tabs.map((t) => (
        <button
          key={t.id}
          role="tab"
          type="button"
          id={`tab-${t.id}`}
          data-testid={`tab-${t.id}`}
          aria-selected={active === t.id}
          aria-controls={`panel-${t.id}`}
          onClick={() => onChange(t.id)}
          className={cx(
            "uiverse-button inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl px-3.5 text-sm font-semibold",
            active === t.id ? "bg-primary text-white shadow-sm" : "text-muted hover:bg-tint/60 hover:text-ink",
          )}
        >
          {t.icon}
          {t.label}
          {t.count !== undefined && <span className={cx("rounded-full px-1.5 text-xs", active === t.id ? "bg-white/20" : "bg-bg")}>{t.count}</span>}
        </button>
      ))}
    </div>
  );
}

export function Stepper({ steps, current }: { steps: string[]; current: number }) {
  return (
    <ol className="flex items-center gap-1.5 sm:gap-2" aria-label="Bosqichlar">
      {steps.map((s, i) => {
        const state = i < current ? "done" : i === current ? "current" : "todo";
        return (
          <li key={s} className="flex min-w-0 flex-1 items-center gap-2" aria-current={state === "current" ? "step" : undefined}>
            <span
              className={cx(
                "grid size-8 shrink-0 place-items-center rounded-full text-sm font-bold transition-colors duration-200",
                state === "done" && "bg-success-solid text-white",
                state === "current" && "bg-primary text-white",
                state === "todo" && "bg-line text-muted",
              )}
            >
              {state === "done" ? <CircleCheck className="size-4" aria-hidden /> : i + 1}
            </span>
            <span className={cx("hidden truncate text-sm font-semibold sm:block", state === "todo" ? "text-muted" : "text-ink")}>{s}</span>
            {i < steps.length - 1 && <span className={cx("h-0.5 flex-1 rounded transition-colors duration-200", i < current ? "bg-success-solid" : "bg-line")} aria-hidden />}
          </li>
        );
      })}
    </ol>
  );
}
