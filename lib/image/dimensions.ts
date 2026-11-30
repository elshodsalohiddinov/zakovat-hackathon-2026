// Rasm o'lchamini fayl sarlavhasidan (dekodlamasdan) o'qiydi — juda katta piksel sonli «bomba» rasmlarni oldindan rad etish uchun.
// Brauzer ham, server ham ishlatadi.

export type ImageInfo = { ok: true; width: number; height: number } | { ok: false };

export function imageInfo(bytes: Uint8Array, mime: string): ImageInfo {
  if (mime === "image/png") {
    const sig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
    if (bytes.length < 24 || !sig.every((b, i) => bytes[i] === b)) return { ok: false };
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    return { ok: true, width: dv.getUint32(16), height: dv.getUint32(20) };
  }
  if (mime === "image/jpeg") {
    if (bytes[0] !== 0xff || bytes[1] !== 0xd8) return { ok: false };
    let i = 2;
    while (i + 9 < bytes.length) {
      if (bytes[i] !== 0xff) return { ok: false };
      const marker = bytes[i + 1];
      const len = (bytes[i + 2] << 8) | bytes[i + 3];
      if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
        return { ok: true, height: (bytes[i + 5] << 8) | bytes[i + 6], width: (bytes[i + 7] << 8) | bytes[i + 8] };
      }
      i += 2 + len;
    }
    return { ok: false };
  }
  if (mime === "image/webp") {
    if (bytes.length < 30 || String.fromCharCode(...bytes.subarray(0, 4)) !== "RIFF" || String.fromCharCode(...bytes.subarray(8, 12)) !== "WEBP") return { ok: false };
    const chunk = String.fromCharCode(...bytes.subarray(12, 16));
    if (chunk === "VP8X") {
      const w = 1 + (bytes[24] | (bytes[25] << 8) | (bytes[26] << 16));
      const h = 1 + (bytes[27] | (bytes[28] << 8) | (bytes[29] << 16));
      return { ok: true, width: w, height: h };
    }
    if (chunk === "VP8L") {
      const b = bytes.subarray(21, 25);
      const w = 1 + (((b[1] & 0x3f) << 8) | b[0]);
      const h = 1 + (((b[3] & 0x0f) << 10) | (b[2] << 2) | ((b[1] & 0xc0) >> 6));
      return { ok: true, width: w, height: h };
    }
    if (chunk === "VP8 ") {
      const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
      return { ok: true, width: dv.getUint16(26, true) & 0x3fff, height: dv.getUint16(28, true) & 0x3fff };
    }
    return { ok: false };
  }
  return { ok: false };
}

/** QR uchun ruxsat etilgan eng katta o'lchamlar: 40 megapiksel va 12 000 px tomon. */
export const QR_MAX_PIXELS = 40_000_000;
export const QR_MAX_SIDE = 12_000;

export function tooLarge(info: ImageInfo): boolean {
  return info.ok && (info.width * info.height > QR_MAX_PIXELS || Math.max(info.width, info.height) > QR_MAX_SIDE);
}
