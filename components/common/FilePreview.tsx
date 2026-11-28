"use client";

import { useEffect, useState } from "react";
import { FileText } from "lucide-react";
import { cx } from "@/components/ui/basic";
import { fmtBytes } from "@/lib/format";

export function useObjectUrl(blob: Blob | null | undefined): string | null {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!blob) return;
    const created = URL.createObjectURL(blob);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- obyekt URL faqat brauzerda, effekt ichida yaratiladi
    setUrl(created);
    return () => {
      URL.revokeObjectURL(created);
      setUrl(null);
    };
  }, [blob]);
  return blob ? url : null;
}

/** Rasmni <img> orqali, PDF ni esa faqat nom va havola bilan ko'rsatadi. Fayl mazmuni bajarilmaydi. */
export function FilePreview({ blob, name, mime, bytes, className }: { blob: Blob; name: string; mime: string; bytes: number; className?: string }) {
  const url = useObjectUrl(blob);
  const isImage = mime.startsWith("image/");
  return (
    <div className={cx("overflow-hidden rounded-xl border border-line bg-bg", className)}>
      {isImage ? (
        url ? (
          // eslint-disable-next-line @next/next/no-img-element -- lokal blob rasm, optimizatsiya serveriga yuborilmaydi
          <img src={url} alt={`Dalil: ${name}`} className="max-h-72 w-full object-contain" />
        ) : (
          <div className="h-40 animate-pulse bg-line/60" />
        )
      ) : (
        <div className="flex items-center gap-3 p-4">
          <FileText className="size-8 shrink-0 text-primary" aria-hidden />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{name}</p>
            {url && (
              <a href={url} target="_blank" rel="noopener noreferrer" className="text-sm font-semibold text-primary hover:underline">
                PDF ni yangi oynada ochish
              </a>
            )}
          </div>
        </div>
      )}
      <p className="truncate border-t border-line bg-surface px-3 py-1.5 text-xs text-muted">
        {name} · {fmtBytes(bytes)}
      </p>
    </div>
  );
}
