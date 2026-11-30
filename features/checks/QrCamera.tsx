"use client";

import { useEffect, useRef, useState } from "react";
import { CameraOff, X } from "lucide-react";
import { Button, Callout } from "@/components/ui/basic";
import { decodeQrFromCanvas } from "@/lib/qr/decode";

const SCAN_EVERY_MS = 300;
const MAX_SCAN_MS = 60_000;
const FRAME_SIDE = 720;

function cameraError(e: unknown): string {
  const name = (e as { name?: string })?.name ?? "";
  if (name === "NotAllowedError" || name === "SecurityError") return "Kamera ruxsati berilmadi. Brauzer sozlamalarida shu sayt uchun kamerani yoqing yoki QR rasmini yuklang.";
  if (name === "NotFoundError" || name === "OverconstrainedError") return "Qurilmada kamera topilmadi. QR rasmini yuklang.";
  if (name === "NotReadableError") return "Kamera boshqa ilova tomonidan band. Uni yopib, qayta urinib ko‘ring.";
  return "Kamerani ishga tushirib bo‘lmadi. QR rasmini yuklang.";
}

/**
 * Kamera orqali QR o'qish. Faqat komponent ochilganda (foydalanuvchi tugmani bosganda) ishga tushadi.
 * Kadrlar qurilmadan chiqmaydi; kod topilsa, yopilsa, sahifa yashirilsa yoki 60 soniya o'tsa — kamera o'chiriladi.
 */
export function QrCamera({ onResult, onClose }: { onResult: (text: string) => void; onClose: () => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState("");
  const [live, setLive] = useState(false);
  const onResultRef = useRef(onResult);
  useEffect(() => {
    onResultRef.current = onResult;
  }, [onResult]);

  useEffect(() => {
    let stream: MediaStream | null = null;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let stopped = false;
    const started = Date.now();
    const canvas = document.createElement("canvas");

    const stop = () => {
      stopped = true;
      if (timer) clearTimeout(timer);
      stream?.getTracks().forEach((t) => t.stop());
      stream = null;
      if (videoRef.current) videoRef.current.srcObject = null;
      setLive(false);
    };

    const tick = async () => {
      if (stopped) return;
      const video = videoRef.current;
      if (Date.now() - started > MAX_SCAN_MS) {
        stop();
        setError("60 soniyada QR topilmadi. Kodni kameraga yaqinroq tuting va qayta urinib ko‘ring.");
        return;
      }
      if (video && video.readyState >= 2 && video.videoWidth > 0) {
        const scale = Math.min(1, FRAME_SIDE / Math.max(video.videoWidth, video.videoHeight));
        canvas.width = Math.round(video.videoWidth * scale);
        canvas.height = Math.round(video.videoHeight * scale);
        canvas.getContext("2d", { willReadFrequently: true })?.drawImage(video, 0, 0, canvas.width, canvas.height);
        const text = await decodeQrFromCanvas(canvas).catch(() => null);
        if (stopped) return;
        if (text) {
          stop();
          onResultRef.current(text);
          return;
        }
      }
      timer = setTimeout(() => void tick(), SCAN_EVERY_MS);
    };

    const onHidden = () => {
      if (document.visibilityState === "hidden") {
        stop();
        setError("Sahifa yashirilgani uchun kamera o‘chirildi. Qayta yoqish uchun tugmani bosing.");
      }
    };

    (async () => {
      if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
        setError("Kamera faqat xavfsiz (https) sahifada ishlaydi. QR rasmini yuklang.");
        return;
      }
      try {
        const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false });
        if (stopped) {
          s.getTracks().forEach((t) => t.stop());
          return;
        }
        stream = s;
        const video = videoRef.current;
        if (video) {
          video.srcObject = s;
          await video.play().catch(() => undefined);
        }
        setLive(true);
        void tick();
      } catch (e) {
        if (!stopped) setError(cameraError(e));
      }
    })();

    document.addEventListener("visibilitychange", onHidden);
    return () => {
      document.removeEventListener("visibilitychange", onHidden);
      stop();
    };
  }, []);

  return (
    <div className="space-y-2" data-testid="qr-camera">
      {error ? (
        <div role="alert" data-testid="camera-error">
          <Callout tone="warning">{error}</Callout>
        </div>
      ) : (
        <div className="relative overflow-hidden rounded-xl border border-line bg-black">
          <video ref={videoRef} className="aspect-[4/3] w-full object-cover" playsInline muted aria-label="Kamera ko‘rinishi" data-testid="camera-video" />
          <div className="pointer-events-none absolute inset-[18%] rounded-2xl border-2 border-white/80" aria-hidden />
          <p className="absolute inset-x-0 bottom-0 bg-black/55 px-3 py-1.5 text-center text-[12.5px] text-white" role="status" aria-live="polite">
            {live ? "QR kodni ramka ichiga tuting…" : "Kamera yoqilmoqda…"}
          </p>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="outline" size="sm" onClick={onClose} data-testid="camera-stop">
          {error ? <X className="size-4" aria-hidden /> : <CameraOff className="size-4" aria-hidden />} {error ? "Yopish" : "Kamerani o‘chirish"}
        </Button>
        <span className="text-[12px] text-muted">Tasvir qurilmadan chiqmaydi va saqlanmaydi. Havola avtomatik ochilmaydi.</span>
      </div>
    </div>
  );
}
