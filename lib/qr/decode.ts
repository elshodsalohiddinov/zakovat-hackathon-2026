// QR-kodni faqat brauzer ichida o'qiydi. O'qilgan havola HECH QACHON avtomatik ochilmaydi.
// Avval brauzerning o'z BarcodeDetector'i (mavjud bo'lsa), bo'lmasa jsQR (faqat kerak bo'lganda yuklanadi).

import { imageInfo, tooLarge } from "@/lib/image/dimensions";

const MAX_SIDE = 1600;

export class QrImageError extends Error {
  constructor(public code: "too_large" | "unreadable") {
    super(code);
  }
}

interface BarcodeDetectorLike {
  detect(source: ImageBitmapSource): Promise<{ rawValue: string }[]>;
}

let detector: BarcodeDetectorLike | null | undefined;
function nativeDetector(): BarcodeDetectorLike | null {
  if (detector !== undefined) return detector;
  const Ctor = (globalThis as unknown as { BarcodeDetector?: new (o: { formats: string[] }) => BarcodeDetectorLike }).BarcodeDetector;
  try {
    detector = Ctor ? new Ctor({ formats: ["qr_code"] }) : null;
  } catch {
    detector = null;
  }
  return detector;
}

async function viaBarcodeDetector(source: ImageBitmapSource): Promise<string | null> {
  const d = nativeDetector();
  if (!d) return null;
  try {
    const found = await d.detect(source);
    return found[0]?.rawValue ?? null;
  } catch {
    return null;
  }
}

let jsqrPromise: Promise<typeof import("jsqr").default> | null = null;
function loadJsQr() {
  jsqrPromise ??= import("jsqr").then((m) => m.default);
  return jsqrPromise;
}

/** Canvas'dagi tasvirdan QR o'qiydi (kamera kadri yoki kichraytirilgan rasm). */
export async function decodeQrFromCanvas(canvas: HTMLCanvasElement): Promise<string | null> {
  const native = await viaBarcodeDetector(canvas);
  if (native) return native;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;
  const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const jsQR = await loadJsQr();
  return jsQR(image.data, canvas.width, canvas.height)?.data ?? null;
}

export async function decodeQrFromFile(file: Blob): Promise<string | null> {
  // Dekodlashdan OLDIN sarlavhadagi o'lcham tekshiriladi (decompression bomb himoyasi).
  const head = new Uint8Array(await file.slice(0, 64 * 1024).arrayBuffer());
  if (tooLarge(imageInfo(head, file.type))) throw new QrImageError("too_large");
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new QrImageError("unreadable");
  }
  try {
    if (bitmap.width * bitmap.height > 40_000_000) throw new QrImageError("too_large");
    const native = await viaBarcodeDetector(bitmap);
    if (native) return native;
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) throw new QrImageError("unreadable");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(bitmap, 0, 0, width, height);
    const image = ctx.getImageData(0, 0, width, height);
    const jsQR = await loadJsQr();
    const code = jsQR(image.data, width, height);
    return code ? code.data : null;
  } finally {
    bitmap.close();
  }
}
