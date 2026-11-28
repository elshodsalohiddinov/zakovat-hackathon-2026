"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";
import { Download, Eye, FileText, ImageOff, Minus, Plus, X } from "lucide-react";
import { cx } from "@/components/ui/basic";
import { fmtBytes, downloadBlob } from "@/lib/format";
import { isImageMime, makeThumbnail } from "@/lib/image/thumb";

export function useObjectUrl(blob: Blob | null | undefined): string | null {
  const [entry, setEntry] = useState<{ blob: Blob; url: string } | null>(null);
  useEffect(() => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- obyekt URL faqat brauzerda, effekt ichida yaratiladi
    setEntry({ blob, url });
    return () => URL.revokeObjectURL(url);
  }, [blob]);
  return blob && entry?.blob === blob ? entry.url : null;
}

/**
 * Faylning kichik ko'rinishi. Rasm uchun tayyor thumbnail ishlatiladi; bo'lmasa bir marta
 * fon rejimida yaratiladi (asl rasm sahifada katta o'lchamda hech qachon chizilmaydi).
 */
export function Thumb({ blob, thumb, mime, name, className, onThumb }: { blob: Blob; thumb?: Blob; mime: string; name: string; className?: string; onThumb?: (t: Blob) => void }) {
  const [made, setMade] = useState<{ source: Blob; thumb: Blob | null } | null>(null);
  const image = isImageMime(mime);
  useEffect(() => {
    if (!image || thumb) return;
    let alive = true;
    void makeThumbnail(blob).then((r) => {
      if (!alive) return;
      setMade({ source: blob, thumb: r?.thumb ?? null });
      if (r) onThumb?.(r.thumb);
    });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- faqat fayl o'zgarganda qayta yaratiladi
  }, [blob, thumb, image]);
  const generated = made?.source === blob ? made.thumb : undefined;
  const shown = thumb ?? generated ?? null;
  const url = useObjectUrl(shown);
  const failed = image && !thumb && made?.source === blob && made.thumb === null;

  return (
    <span className={cx("relative grid shrink-0 place-items-center overflow-hidden rounded-xl border border-line bg-bg", className)} data-testid="thumb">
      {!image ? (
        <FileText className="size-7 text-primary" aria-hidden />
      ) : failed ? (
        <ImageOff className="size-6 text-muted" aria-hidden />
      ) : url ? (
        // eslint-disable-next-line @next/next/no-img-element -- lokal blob thumbnail, optimizatsiya serveriga yuborilmaydi
        <img src={url} alt={`Kichik ko‘rinish: ${name}`} className="size-full object-contain" draggable={false} />
      ) : (
        <span className="size-full animate-pulse bg-line/60" aria-hidden />
      )}
    </span>
  );
}

/** To'liq rasm ko'rish oynasi: ekranga sig'adi, kattalashtirish, Esc bilan yopiladi, fokus qaytadi. */
export function Lightbox({ blob, name, mime, onClose }: { blob: Blob; name: string; mime: string; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [zoom, setZoom] = useState(1);
  const url = useObjectUrl(blob);
  const image = isImageMime(mime);

  useEffect(() => {
    const d = ref.current;
    const opener = document.activeElement as HTMLElement | null;
    if (d && !d.open) d.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
      opener?.focus?.();
    };
  }, []);

  return (
    <dialog
      ref={ref}
      aria-label={`Ko‘rish: ${name}`}
      data-testid="lightbox"
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) ref.current?.close();
      }}
      className="m-auto h-[min(92dvh,900px)] w-[min(94vw,1100px)] max-w-none overflow-hidden rounded-2xl border border-line bg-surface p-0 text-ink shadow-lift"
    >
      <div className="flex h-full flex-col">
        <div className="flex items-center gap-2 border-b border-line px-3 py-2">
          <p className="min-w-0 flex-1 truncate text-sm font-semibold" title={name}>
            {name}
          </p>
          {image && (
            <>
              <button type="button" aria-label="Kichraytirish" className="grid size-10 place-items-center rounded-lg hover:bg-bg disabled:opacity-40" disabled={zoom <= 1} onClick={() => setZoom((z) => Math.max(1, z - 0.5))}>
                <Minus className="size-4" aria-hidden />
              </button>
              <span className="w-12 text-center text-xs text-muted" aria-live="polite">
                {Math.round(zoom * 100)}%
              </span>
              <button type="button" aria-label="Kattalashtirish" className="grid size-10 place-items-center rounded-lg hover:bg-bg disabled:opacity-40" disabled={zoom >= 3} onClick={() => setZoom((z) => Math.min(3, z + 0.5))}>
                <Plus className="size-4" aria-hidden />
              </button>
            </>
          )}
          <button type="button" aria-label="Yuklab olish" className="grid size-10 place-items-center rounded-lg hover:bg-bg" onClick={() => downloadBlob(blob, name)}>
            <Download className="size-4" aria-hidden />
          </button>
          <button type="button" aria-label="Yopish" data-testid="lightbox-close" className="grid size-10 place-items-center rounded-lg hover:bg-bg" onClick={() => ref.current?.close()}>
            <X className="size-5" aria-hidden />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-auto bg-bg">
          {image ? (
            url && (
              // eslint-disable-next-line @next/next/no-img-element -- lokal blob, faqat foydalanuvchi bosganda ochiladi
              <img
                src={url}
                alt={name}
                data-testid="lightbox-image"
                className="mx-auto block object-contain"
                style={zoom === 1 ? { maxWidth: "100%", maxHeight: "100%", height: "100%" } : { width: `${zoom * 100}%`, maxWidth: "none" }}
              />
            )
          ) : (
            <div className="grid h-full place-items-center p-6 text-center">
              <div>
                <FileText className="mx-auto size-12 text-primary" aria-hidden />
                <p className="mt-2 text-sm text-muted">PDF brauzerning o‘z ko‘rgichida ochiladi.</p>
                {url && (
                  <a href={url} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex min-h-10 items-center font-semibold text-primary hover:underline">
                    PDF ni yangi oynada ochish
                  </a>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </dialog>
  );
}

/** Bitta fayl qatori: thumbnail + nom (bir qatorda kesiladi) + hajm + amallar. Sahifani hech qachon kengaytirmaydi. */
export function FileRow({
  blob,
  thumb,
  name,
  mime,
  bytes,
  meta,
  actions,
  onThumb,
  testId,
}: {
  blob: Blob;
  thumb?: Blob;
  name: string;
  mime: string;
  bytes: number;
  meta?: ReactNode;
  actions?: ReactNode;
  onThumb?: (t: Blob) => void;
  testId?: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="flex min-w-0 items-center gap-3 rounded-2xl border border-line bg-surface p-2.5" data-testid={testId}>
      <button type="button" onClick={() => setOpen(true)} aria-label={`Ko‘rish: ${name}`} className="shrink-0 rounded-xl focus-visible:outline-2" data-testid="thumb-open">
        <Thumb blob={blob} thumb={thumb} mime={mime} name={name} className="size-[88px]" onThumb={onThumb} />
      </button>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold" title={name}>
          {name}
        </p>
        <p className="text-xs text-muted">
          {mime === "application/pdf" ? "PDF" : mime.replace("image/", "").toUpperCase()} · {fmtBytes(bytes)}
        </p>
        {meta}
        <div className="mt-1.5 flex flex-wrap gap-1">
          <button type="button" onClick={() => setOpen(true)} className="inline-flex min-h-9 items-center gap-1 rounded-lg px-2 text-xs font-semibold text-primary hover:bg-tint">
            <Eye className="size-3.5" aria-hidden /> Ko‘rish
          </button>
          {actions}
        </div>
      </div>
      {open && <Lightbox blob={blob} name={name} mime={mime} onClose={() => setOpen(false)} />}
    </div>
  );
}
