// QR-kodni faqat brauzer ichida o'qiydi. O'qilgan havola HECH QACHON avtomatik ochilmaydi.

const MAX_SIDE = 1600;

export async function decodeQrFromFile(file: Blob): Promise<string | null> {
  const bitmap = await createImageBitmap(file);
  try {
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) throw new Error("Canvas mavjud emas");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(bitmap, 0, 0, width, height);
    const image = ctx.getImageData(0, 0, width, height);
    const { default: jsQR } = await import("jsqr");
    const code = jsQR(image.data, width, height);
    return code ? code.data : null;
  } finally {
    bitmap.close();
  }
}
