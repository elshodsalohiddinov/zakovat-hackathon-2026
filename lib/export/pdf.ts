import { PDFDocument, type PDFFont, degrees, rgb } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";

export interface PdfInput {
  title: string;
  body: string;
  regularFont: ArrayBuffer | Uint8Array;
  boldFont: ArrayBuffer | Uint8Array;
  watermark?: string;
  footer?: string;
}

const A4: [number, number] = [595.28, 841.89];
const MM = 2.83465;
const MARGIN = 20 * MM;
const BODY_SIZE = 11;
const LINE = 16;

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

/** A4 formatdagi ko'p sahifali, Unicode (o'zbek lotin va kirill) PDF yaratadi. */
export async function buildPdf(input: PdfInput): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  const regular = await doc.embedFont(input.regularFont, { subset: true });
  const bold = await doc.embedFont(input.boldFont, { subset: true });
  doc.setTitle(input.title);
  doc.setCreator("DalilBox (qoralama)");

  const width = A4[0] - MARGIN * 2;
  const bottom = MARGIN + 18;
  let page = doc.addPage(A4);
  let y = A4[1] - MARGIN;

  for (const line of wrapText(input.title, bold, 14, width)) {
    const w = bold.widthOfTextAtSize(line, 14);
    page.drawText(line, { x: MARGIN + (width - w) / 2, y: y - 14, size: 14, font: bold, color: rgb(0.09, 0.13, 0.24) });
    y -= 20;
  }
  y -= 8;

  for (const line of wrapText(input.body, regular, BODY_SIZE, width)) {
    if (y - LINE < bottom) {
      page = doc.addPage(A4);
      y = A4[1] - MARGIN;
    }
    if (line) page.drawText(line, { x: MARGIN, y: y - BODY_SIZE, size: BODY_SIZE, font: regular, color: rgb(0.09, 0.13, 0.24) });
    y -= LINE;
  }

  const pages = doc.getPages();
  pages.forEach((p, i) => {
    if (input.watermark) {
      p.drawText(input.watermark, { x: 110, y: 250, size: 96, font: bold, color: rgb(0.76, 0.25, 0.33), opacity: 0.14, rotate: degrees(45) });
    }
    const label = `Sahifa ${i + 1} / ${pages.length}`;
    const lw = regular.widthOfTextAtSize(label, 8);
    p.drawText(label, { x: A4[0] - MARGIN - lw, y: MARGIN - 6, size: 8, font: regular, color: rgb(0.39, 0.44, 0.55) });
    if (input.footer) p.drawText(input.footer, { x: MARGIN, y: MARGIN - 6, size: 8, font: regular, color: rgb(0.39, 0.44, 0.55) });
  });

  return doc.save();
}

/** Brauzerda shriftlarni o'z saytimizdan yuklab, PDF yaratadi (tashqi serverga so'rov yo'q). */
export async function buildPdfInBrowser(input: Omit<PdfInput, "regularFont" | "boldFont">): Promise<Blob> {
  const [regularFont, boldFont] = await Promise.all(
    ["/fonts/DejaVuSans.ttf", "/fonts/DejaVuSans-Bold.ttf"].map(async (url) => {
      const res = await fetch(url);
      if (!res.ok) throw new Error("Shrift yuklanmadi");
      return res.arrayBuffer();
    }),
  );
  const bytes = await buildPdf({ ...input, regularFont, boldFont });
  const copy = new Uint8Array(bytes.length);
  copy.set(bytes);
  return new Blob([copy], { type: "application/pdf" });
}
