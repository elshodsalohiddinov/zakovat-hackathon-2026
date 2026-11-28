// Gemini kalitini tashxislash: kalit QIYMATINI hech qachon chiqarmaydi.
// Ishlatish: node scripts/gemini-diagnose.mjs
import { readFileSync } from "node:fs";
import { GoogleGenAI } from "@google/genai";

const env = readFileSync(new URL("../.env.local", import.meta.url), "utf8");
const key = ((env.match(/^GEMINI_API_KEY=(.*)$/m) ?? [])[1] ?? "").trim();
const model = ((env.match(/^GEMINI_MODEL=(.*)$/m) ?? [])[1] ?? "gemini-2.5-flash").trim();
const scrub = (s) => String(s).split(key).join("[KALIT]").slice(0, 400);

console.log(`kalit bor: ${key.length >= 20}`);
if (!key) process.exit(1);
const ai = new GoogleGenAI({ apiKey: key });

try {
  const pager = await ai.models.list({ config: { pageSize: 100 } });
  const names = [];
  for await (const m of pager) {
    if ((m.supportedActions ?? []).includes("generateContent")) names.push(m.name?.replace("models/", ""));
    if (names.length > 80) break;
  }
  console.log(`generateContent qo'llaydigan modellar (${names.length}):`, names.filter((n) => /flash|pro/.test(n ?? "")).join(", "));
} catch (e) {
  console.log("list xato:", e?.status, scrub(e?.message));
}

for (const m of (process.argv.slice(2).length ? process.argv.slice(2) : [model])) {
  try {
    const t = Date.now();
    const r = await ai.models.generateContent({ model: m, contents: "Faqat 'salom' deb javob ber.", config: { maxOutputTokens: 20 } });
    console.log(`${m}: OK ${Date.now() - t} ms → ${JSON.stringify((r.text ?? "").slice(0, 30))}`);
  } catch (e) {
    console.log(`${m}: XATO status=${e?.status} ${scrub(e?.message)}`);
  }
}
