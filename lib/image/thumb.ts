// Rasm uchun kichik ko'rinish (thumbnail) yaratish. ASL FAYL O'ZGARMAYDI — bu alohida, faqat ekran uchun nusxa.
// createImageBitmap rasmni brauzerda asosiy oqimdan tashqarida dekod qiladi (EXIF orientatsiya hisobga olinadi).

export const THUMB_MAX = 320;

export interface ThumbResult {
  thumb: Blob;
  width: number;
  height: number;
}

export function isImageMime(mime: string): boolean {
  return mime === "image/png" || mime === "image/jpeg" || mime === "image/webp";
}

export async function makeThumbnail(file: Blob, max: number = THUMB_MAX): Promise<ThumbResult | null> {
  if (!isImageMime(file.type) || typeof createImageBitmap !== "function") return null;
  let bitmap: ImageBitmap | null = null;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const { width, height } = bitmap;
    const scale = Math.min(1, max / Math.max(width, height));
    const w = Math.max(1, Math.round(width * scale));
    const h = Math.max(1, Math.round(height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.drawImage(bitmap, 0, 0, w, h);
    const thumb = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", 0.82));
    return thumb ? { thumb, width, height } : null;
  } catch {
    return null; // buzilgan yoki dekod qilib bo'lmaydigan rasm — chaqiruvchi xabar beradi
  } finally {
    bitmap?.close();
  }
}

/** PDF ilovasi uchun: rasmni berilgan maksimal o'lchamgacha kichraytirib JPEG/PNG qiladi (pdf-lib WebP'ni qo'llamaydi). */
export async function toPdfImage(file: Blob, maxSide = 1600): Promise<{ bytes: Uint8Array; kind: "jpg" | "png"; width: number; height: number } | null> {
  if (!isImageMime(file.type)) return null;
  let bitmap: ImageBitmap | null = null;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    const w = Math.max(1, Math.round(bitmap.width * scale));
    const h = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    const png = file.type === "image/png";
    if (!png) {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, w, h);
    }
    ctx.drawImage(bitmap, 0, 0, w, h);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, png ? "image/png" : "image/jpeg", 0.86));
    if (!blob) return null;
    return { bytes: new Uint8Array(await blob.arrayBuffer()), kind: png ? "png" : "jpg", width: w, height: h };
  } catch {
    return null;
  } finally {
    bitmap?.close();
  }
}
