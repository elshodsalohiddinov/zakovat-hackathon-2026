"use client";

import { type ChangeEvent, type DragEvent, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes, useId, useRef, useState } from "react";
import { Upload } from "lucide-react";
import { cx } from "@/components/ui/basic";

const CONTROL =
  "w-full rounded-xl border bg-surface px-3.5 py-2.5 text-ink placeholder:text-muted/70 transition-colors duration-150 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25 disabled:bg-bg disabled:text-muted";

interface FieldShell {
  label: string;
  error?: string;
  helper?: ReactNode;
  required?: boolean;
  hideLabel?: boolean;
}

function Shell({ id, label, error, helper, required, hideLabel, children }: FieldShell & { id: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <label htmlFor={id} className={cx("mb-1.5 block text-sm font-semibold", hideLabel && "sr-only")}>
        {label}
        {required && (
          <span className="text-danger" aria-hidden>
            {" "}
            *
          </span>
        )}
      </label>
      {children}
      {error ? (
        <p id={`${id}-err`} role="alert" className="mt-1.5 text-[13px] font-medium text-danger">
          {error}
        </p>
      ) : (
        helper && (
          <p id={`${id}-help`} className="mt-1.5 text-[13px] text-muted">
            {helper}
          </p>
        )
      )}
    </div>
  );
}

function aria(id: string, error?: string, helper?: ReactNode) {
  return { "aria-invalid": error ? true : undefined, "aria-describedby": error ? `${id}-err` : helper ? `${id}-help` : undefined };
}

export function Input({ label, error, helper, required, hideLabel, className, id: givenId, ...rest }: FieldShell & InputHTMLAttributes<HTMLInputElement>) {
  const auto = useId();
  const id = givenId ?? auto;
  return (
    <Shell id={id} label={label} error={error} helper={helper} required={required} hideLabel={hideLabel}>
      <input id={id} required={required} className={cx(CONTROL, "min-h-11", error ? "border-danger" : "border-line", className)} {...aria(id, error, helper)} {...rest} />
    </Shell>
  );
}

export function Textarea({ label, error, helper, required, hideLabel, className, id: givenId, rows = 4, ...rest }: FieldShell & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const auto = useId();
  const id = givenId ?? auto;
  return (
    <Shell id={id} label={label} error={error} helper={helper} required={required} hideLabel={hideLabel}>
      <textarea id={id} rows={rows} required={required} className={cx(CONTROL, "resize-y", error ? "border-danger" : "border-line", className)} {...aria(id, error, helper)} {...rest} />
    </Shell>
  );
}

export function Select({ label, error, helper, required, hideLabel, className, id: givenId, children, ...rest }: FieldShell & SelectHTMLAttributes<HTMLSelectElement>) {
  const auto = useId();
  const id = givenId ?? auto;
  return (
    <Shell id={id} label={label} error={error} helper={helper} required={required} hideLabel={hideLabel}>
      <select id={id} required={required} className={cx(CONTROL, "min-h-11 pr-8", error ? "border-danger" : "border-line", className)} {...aria(id, error, helper)} {...rest}>
        {children}
      </select>
    </Shell>
  );
}

export function Checkbox({ label, className, id: givenId, ...rest }: { label: ReactNode } & InputHTMLAttributes<HTMLInputElement>) {
  const auto = useId();
  const id = givenId ?? auto;
  return (
    <label htmlFor={id} className={cx("flex min-h-11 cursor-pointer items-start gap-3 py-2 text-sm", className)}>
      <input id={id} type="checkbox" className="mt-0.5 size-5 shrink-0 rounded accent-primary" {...rest} />
      <span>{label}</span>
    </label>
  );
}

export function Switch({ label, checked, onChange, id: givenId }: { label: string; checked: boolean; onChange: (v: boolean) => void; id?: string }) {
  const auto = useId();
  const id = givenId ?? auto;
  return (
    <div className="flex min-h-11 items-center justify-between gap-4">
      <label htmlFor={id} className="text-sm font-semibold">
        {label}
      </label>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={cx("relative h-7 w-12 shrink-0 rounded-full transition-colors duration-150", checked ? "bg-primary" : "bg-line")}
      >
        <span className={cx("absolute top-0.5 left-0.5 size-6 rounded-full bg-white shadow transition-transform duration-150", checked && "translate-x-5")} />
      </button>
    </div>
  );
}

interface FileDropProps {
  label: string;
  accept: string;
  hint: string;
  multiple?: boolean;
  onFiles: (files: File[]) => void;
  testId?: string;
}

export function FileDrop({ label, accept, hint, multiple, onFiles, testId }: FileDropProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const id = useId();

  function onChange(e: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    if (files.length) onFiles(files);
    e.target.value = "";
  }
  function onDrop(e: DragEvent<HTMLLabelElement>) {
    e.preventDefault();
    setOver(false);
    const files = Array.from(e.dataTransfer.files ?? []);
    if (files.length) onFiles(multiple ? files : files.slice(0, 1));
  }

  return (
    <label
      htmlFor={id}
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={onDrop}
      className={cx(
        "flex min-h-28 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed px-4 py-5 text-center transition-colors duration-150 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/25",
        over ? "border-primary bg-tint" : "border-line bg-bg hover:border-primary-soft",
      )}
    >
      <Upload className="size-6 text-primary" aria-hidden />
      <span className="text-sm font-semibold">{label}</span>
      <span className="text-xs text-muted">{hint}</span>
      <input ref={inputRef} id={id} data-testid={testId} type="file" accept={accept} multiple={multiple} onChange={onChange} className="sr-only" />
    </label>
  );
}
