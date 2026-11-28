import { PDFDocument, type PDFFont, type PDFPage, degrees, rgb } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";

export interface PdfAnnex {
  /** Ilova sarlavhasi, masalan "Ilova 1: chek.jpg". */
  title: string;
  caption?: string;
  bytes: Uint8Array;
  kind: "jpg" | "png";
  width: number;
  height: number;
}

export interface PdfInput {
  title: string;
  body: string;
  regularFont: ArrayBuffer | Uint8Array;
  boldFont: ArrayBuffer | Uint8Array;
  watermark?: string;
  footer?: string;
  /** Ixtiyoriy: har bir rasm alohida A4 sahifada, kontent maydoniga to'liq sig'dirilgan holda. */
  annexes?: PdfAnnex[];
}

export const A4: [number, number] = [595.28, 841.89];
const MM = 2.83465;
export const MARGIN = 20 * MM;
const BODY_SIZE = 11;
const LINE = 16;
const INK = rgb(0.09, 0.13, 0.24);
const MUTED = rgb(0.39, 0.44, 0.55);

function clean(text: string): string {
  return text.replace(/\r\n?/g, "\n").replace(/\t/g, "    ");
}

/** Matnni sahifa kengligiga sig'diradi; juda uzun so'zlarni harflab bo'ladi. */
export function wrapText(text: string, font: PDFFont, size: number, maxWidth: number): string[] {
  const lines: string[] = [];
  for (const para of clean(text).split("\n")) {
    if (!para.trim()) {
      lines.push("");
      continue;
    }
    let current = "";
    for (const word of para.split(/ +/)) {
      if (!word) continue;
      const candidate = current ? `${current} ${word}` : word;
      if (font.widthOfTextAtSize(candidate, size) <= maxWidth) {
        current = candidate;
        continue;
      }
      if (current) lines.push(current);
      if (font.widthOfTextAtSize(word, size) <= maxWidth) {
        current = word;
        continue;
      }
      let chunk = "";
      for (const ch of word) {
        if (font.widthOfTextAtSize(chunk + ch, size) > maxWidth && chunk) {
          lines.push(chunk);
          chunk = ch;
        } else {
          chunk += ch;
        }
      }
      current = chunk;
    }
    lines.push(current);
  }
  return lines;
}

/**
 * Rasmni berilgan maydonga proporsiyasini saqlab sig'diradi (kesilmaydi, cho'zilmaydi).
 * 1 px = 1 pt dan katta qilib kattalashtirilmaydi — kichik rasm xira bo'lib ketmasligi uchun.
 */
export function fitInto(imgW: number, imgH: number, boxW: number, boxH: number): { width: number; height: number } {
  const scale = Math.min(boxW / imgW, boxH / imgH, 1);
  return { width: imgW * scale, height: imgH * scale };
}

function drawAnnex(page: PDFPage, annex: PdfAnnex, image: Awaited<ReturnType<PDFDocument["embedJpg"]>>, regular: PDFFont, bold: PDFFont) {
  const width = A4[0] - MARGIN * 2;
  let y = A4[1] - MARGIN;
  for (const line of wrapText(annex.title, bold, 12, width).slice(0, 2)) {
    page.drawText(line, { x: MARGIN, y: y - 12, size: 12, font: bold, color: INK });
    y -= 17;
  }
  if (annex.caption) {
    for (const line of wrapText(annex.caption, regular, 9.5, width).slice(0, 3)) {
      page.drawText(line, { x: MARGIN, y: y - 9.5, size: 9.5, font: regular, color: MUTED });
      y -= 13;
    }
  }
  y -= 8;
  const boxTop = y;
  const boxBottom = MARGIN + 18;
  const fit = fitInto(annex.width, annex.height, width, boxTop - boxBottom);
  const x = MARGIN + (width - fit.width) / 2;
  const top = boxTop - fit.height;
  page.drawRectangle({ x: x - 0.5, y: top - 0.5, width: fit.width + 1, height: fit.height + 1, borderColor: rgb(0.86, 0.88, 0.93), borderWidth: 0.5 });
  page.drawImage(image, { x, y: top, width: fit.width, height: fit.height });
}

/** A4 formatdagi ko'p sahifali, Unicode (o'zbek lotin va kirill) PDF yaratadi. */
export async function buildPdf(input: PdfInput, onProgress?: (done: number, total: number) => void): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  const regular = await doc.embedFont(input.regularFont, { subset: true });
  const bold = await doc.embedFont(input.boldFont, { subset: true });
  doc.setTitle(input.title);
  doc.setCreator("DalilBox (qoralama)");
  doc.setProducer("DalilBox");

  const width = A4[0] - MARGIN * 2;
  const bottom = MARGIN + 18;
  let page = doc.addPage(A4);
  let y = A4[1] - MARGIN;

  for (const line of wrapText(input.title, bold, 14, width)) {
    const w = bold.widthOfTextAtSize(line, 14);
    page.drawText(line, { x: MARGIN + (width - w) / 2, y: y - 14, size: 14, font: bold, color: INK });
    y -= 20;
  }
  y -= 8;

  for (const line of wrapText(input.body, regular, BODY_SIZE, width)) {
    if (y - LINE < bottom) {
      page = doc.addPage(A4);
      y = A4[1] - MARGIN;
    }
    if (line) page.drawText(line, { x: MARGIN, y: y - BODY_SIZE, size: BODY_SIZE, font: regular, color: INK });
    y -= LINE;
  }

  const annexes = input.annexes ?? [];
  for (let i = 0; i < annexes.length; i += 1) {
    const a = annexes[i];
    const image = a.kind === "png" ? await doc.embedPng(a.bytes) : await doc.embedJpg(a.bytes);
    drawAnnex(doc.addPage(A4), a, image, regular, bold);
    onProgress?.(i + 1, annexes.length);
  }

  const pages = doc.getPages();
  pages.forEach((p, i) => {
    if (input.watermark) {
      p.drawText(input.watermark, { x: 110, y: 250, size: 96, font: bold, color: rgb(0.76, 0.25, 0.33), opacity: 0.14, rotate: degrees(45) });
    }
    const label = `Sahifa ${i + 1} / ${pages.length}`;
    const lw = regular.widthOfTextAtSize(label, 8);
    p.drawText(label, { x: A4[0] - MARGIN - lw, y: MARGIN - 6, size: 8, font: regular, color: MUTED });
    if (input.footer) p.drawText(input.footer, { x: MARGIN, y: MARGIN - 6, size: 8, font: regular, color: MUTED });
  });

  return doc.save();
}

/** Brauzerda shriftlarni o'z saytimizdan yuklab, PDF yaratadi (tashqi serverga so'rov yo'q). */
export async function buildPdfInBrowser(input: Omit<PdfInput, "regularFont" | "boldFont">, onProgress?: (done: number, total: number) => void): Promise<Blob> {
  const [regularFont, boldFont] = await Promise.all(
    ["/fonts/DejaVuSans.ttf", "/fonts/DejaVuSans-Bold.ttf"].map(async (url) => {
      const res = await fetch(url);
      if (!res.ok) throw new Error("Shrift yuklanmadi");
      return res.arrayBuffer();
    }),
  );
  const bytes = await buildPdf({ ...input, regularFont, boldFont }, onProgress);
  const copy = new Uint8Array(bytes.length);
  copy.set(bytes);
  return new Blob([copy], { type: "application/pdf" });
}

/** Yuklab olinadigan fayl nomi: DalilBox_Murojaat_YYYY-MM-DD.pdf */
export function complaintFileName(isoDate: string): string {
  return `DalilBox_Murojaat_${isoDate.slice(0, 10)}.pdf`;
}
