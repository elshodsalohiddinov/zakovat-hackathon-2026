// Murojaat shablonlari: faqat ruxsat etilgan o'rinbosarlar almashtiriladi, hech qanday kod bajarilmaydi.

export const PLACEHOLDERS = [
  { key: "senderName", label: "Murojaat qiluvchi F.I.Sh." },
  { key: "senderContact", label: "Aloqa ma’lumoti" },
  { key: "senderRegion", label: "Hudud" },
  { key: "recipient", label: "Kimga" },
  { key: "caseTitle", label: "Ish sarlavhasi" },
  { key: "caseDescription", label: "Voqea bayoni" },
  { key: "eventTimeline", label: "Voqealar ketma-ketligi" },
  { key: "amount", label: "Summa" },
  { key: "evidenceList", label: "Ilovalar ro‘yxati" },
  { key: "requestText", label: "Talab" },
  { key: "today", label: "Bugungi sana" },
] as const;

export type PlaceholderKey = (typeof PLACEHOLDERS)[number]["key"];
export type TemplateValues = Partial<Record<PlaceholderKey, string>>;

const KEYS = new Set<string>(PLACEHOLDERS.map((p) => p.key));
const TOKEN = /\{\{\s*([A-Za-z0-9_]+)\s*\}\}/g;

export interface RenderResult {
  text: string;
  unknown: string[];
  empty: string[];
}

/** Bir o'tishda almashtiradi: qo'yilgan matn ichidagi {{...}} qayta ishlanmaydi. */
export function renderTemplate(body: string, values: TemplateValues): RenderResult {
  const unknown = new Set<string>();
  const empty = new Set<string>();
  const text = body.replace(TOKEN, (whole, name: string) => {
    if (!KEYS.has(name)) {
      unknown.add(name);
      return whole;
    }
    const v = (values[name as PlaceholderKey] ?? "").trim();
    if (!v) {
      empty.add(name);
      return "[kiritilmagan]";
    }
    return v;
  });
  return { text, unknown: [...unknown], empty: [...empty] };
}

export function findUnknownPlaceholders(body: string): string[] {
  const out = new Set<string>();
  for (const m of body.matchAll(TOKEN)) if (!KEYS.has(m[1])) out.add(m[1]);
  return [...out];
}

export function placeholderLabel(key: string): string {
  return PLACEHOLDERS.find((p) => p.key === key)?.label ?? key;
}
