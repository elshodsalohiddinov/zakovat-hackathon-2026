/** CSV katagi: qo'shtirnoqlar ikkilanadi; formula sifatida ochilishi mumkin bo'lgan qiymatlar (=,+,-,@) zararsizlantiriladi. */
export function csvCell(v: string): string {
  const safe = /^[=+\-@\t\r]/.test(v) ? `'${v}` : v;
  return `"${safe.replace(/"/g, '""')}"`;
}

/** Excel o'zbekcha harflarni to'g'ri ochishi uchun BOM bilan. */
export function toCsv(head: string[], rows: string[][]): string {
  return `\uFEFF${[head, ...rows].map((r) => r.map(csvCell).join(",")).join("\r\n")}`;
}
