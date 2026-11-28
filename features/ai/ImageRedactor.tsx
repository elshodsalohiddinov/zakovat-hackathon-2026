"use client";

import { type PointerEvent, useEffect, useRef, useState } from "react";
import { Eraser, Undo2 } from "lucide-react";
import { Button } from "@/components/ui/basic";

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

const MAX_SIDE = 1600;

/**
 * Rasm ustida qora to'rtburchaklar chizib maxfiy joylarni yopish. Natija — YANGI JPEG baytlar:
 * yopilgan piksellar haqiqatan qora bo'ladi, EXIF/joylashuv metama'lumotlari tushib qoladi.
 */
export function ImageRedactor({ file, onChange }: { file: Blob; onChange: (out: { blob: Blob; masks: number; width: number; height: number } | null) => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [bitmap, setBitmap] = useState<ImageBitmap | null>(null);
  const [error, setError] = useState("");
  const [rects, setRects] = useState<Rect[]>([]);
  const [draft, setDraft] = useState<Rect | null>(null);
  const start = useRef<{ x: number; y: number } | null>(null);
  const onChangeRef = useRef(onChange);
  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    let alive = true;
    let made: ImageBitmap | null = null;
    void (async () => {
      try {
        const src = await createImageBitmap(file, { imageOrientation: "from-image" });
        const scale = Math.min(1, MAX_SIDE / Math.max(src.width, src.height));
        made = scale < 1 ? await createImageBitmap(src, { resizeWidth: Math.round(src.width * scale), resizeHeight: Math.round(src.height * scale), resizeQuality: "high" }) : src;
        if (made !== src) src.close();
        if (alive) setBitmap(made);
      } catch {
        if (alive) setError("Rasmni ochib bo‘lmadi (buzilgan yoki qo‘llanmaydigan format).");
      }
    })();
    return () => {
      alive = false;
      made?.close();
    };
  }, [file]);

  // Ekranga chizish
  useEffect(() => {
    const c = canvasRef.current;
    if (!c || !bitmap) return;
    c.width = bitmap.width;
    c.height = bitmap.height;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(bitmap, 0, 0);
    ctx.fillStyle = "#000";
    for (const r of [...rects, ...(draft ? [draft] : [])]) ctx.fillRect(r.x, r.y, r.w, r.h);
    if (draft) {
      ctx.strokeStyle = "#7150f4";
      ctx.lineWidth = Math.max(2, bitmap.width / 300);
      ctx.strokeRect(draft.x, draft.y, draft.w, draft.h);
    }
  }, [bitmap, rects, draft]);

  // Har o'zgarishda yuboriladigan nusxani qayta yaratish
  useEffect(() => {
    if (!bitmap) return;
    let alive = true;
    const off = document.createElement("canvas");
    off.width = bitmap.width;
    off.height = bitmap.height;
    const ctx = off.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, off.width, off.height);
    ctx.drawImage(bitmap, 0, 0);
    ctx.fillStyle = "#000";
    for (const r of rects) ctx.fillRect(r.x, r.y, r.w, r.h);
    off.toBlob(
      (blob) => {
        if (alive) onChangeRef.current(blob ? { blob, masks: rects.length, width: off.width, height: off.height } : null);
      },
      "image/jpeg",
      0.88,
    );
    return () => {
      alive = false;
    };
  }, [bitmap, rects]);

  function point(e: PointerEvent<HTMLCanvasElement>) {
    const c = canvasRef.current!;
    const box = c.getBoundingClientRect();
    return { x: ((e.clientX - box.left) / box.width) * c.width, y: ((e.clientY - box.top) / box.height) * c.height };
  }
  const norm = (a: { x: number; y: number }, b: { x: number; y: number }): Rect => ({ x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(a.x - b.x), h: Math.abs(a.y - b.y) });

  function band(which: "top" | "bottom") {
    if (!bitmap) return;
    const h = Math.round(bitmap.height * 0.2);
    setRects((p) => [...p, { x: 0, y: which === "top" ? 0 : bitmap.height - h, w: bitmap.width, h }]);
  }

  if (error)
    return (
      <p role="alert" className="text-sm text-danger" data-testid="redactor-error">
        {error}
      </p>
    );

  return (
    <div className="space-y-2" data-testid="redactor">
      <p className="text-[13px] text-muted">Karta raqami, telefon, ism, QR yoki ID bo‘lsa — sichqoncha yoki barmoq bilan surib, ustini qora bilan yoping.</p>
      <div className="grid place-items-center overflow-hidden rounded-xl border border-line bg-bg p-1.5">
        <canvas
          ref={canvasRef}
          className="block max-h-[240px] max-w-full cursor-crosshair touch-none object-contain"
          role="img"
          aria-label={`Maskalash maydoni: ${rects.length} ta joy yopilgan`}
          data-testid="redactor-canvas"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            start.current = point(e);
            setDraft({ ...start.current, w: 0, h: 0 });
          }}
          onPointerMove={(e) => {
            if (start.current) setDraft(norm(start.current, point(e)));
          }}
          onPointerUp={(e) => {
            if (start.current) {
              const r = norm(start.current, point(e));
              if (r.w > 4 && r.h > 4) setRects((p) => [...p, r]);
            }
            start.current = null;
            setDraft(null);
          }}
        />
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        <Button size="sm" variant="outline" onClick={() => band("top")} data-testid="redact-top">
          Yuqori 20% ni yopish
        </Button>
        <Button size="sm" variant="outline" onClick={() => band("bottom")} data-testid="redact-bottom">
          Pastki 20% ni yopish
        </Button>
        <Button size="sm" variant="ghost" onClick={() => setRects((p) => p.slice(0, -1))} disabled={rects.length === 0} data-testid="redact-undo">
          <Undo2 className="size-4" aria-hidden /> Ortga
        </Button>
        <Button size="sm" variant="ghost" onClick={() => setRects([])} disabled={rects.length === 0}>
          <Eraser className="size-4" aria-hidden /> Tozalash
        </Button>
        <span className="text-xs font-semibold text-muted" data-testid="redact-count">
          {rects.length} ta joy yopildi
        </span>
      </div>
    </div>
  );
}
