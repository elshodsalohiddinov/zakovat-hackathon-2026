// Bosh sahifadagi «Chekni tez tekshirish» kartasida tanlangan faylni tekshiruv sahifasiga
// mijoz tomonidagi navigatsiya orqali uzatish uchun (xotirada, hech qayerga saqlanmaydi).
let pendingReceipt: File | null = null;

export function setPendingReceipt(file: File): void {
  pendingReceipt = file;
}

export function takePendingReceipt(): File | null {
  const f = pendingReceipt;
  pendingReceipt = null;
  return f;
}
