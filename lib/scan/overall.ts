// Havola/QR natijasining umumiy holatini aniqlash. Hech qanday «foiz» yoki «100% xavfsiz» yo'q.
import type { AnalysisResult, ExternalCheck, Finding, ScanOverall } from "@/types/domain";

export const URL_RULES_VERSION = "2.0.0";

export const LIMITATION_EXTERNAL_NOT_CHECKED = "Sayt obro‘si tashqi manba bilan tekshirilmagan. Bu yerda faqat manzilning yozilishidagi belgilar ko‘rsatiladi.";

export const THREAT_LABEL: Record<string, string> = {
  MALWARE: "zararli dastur tarqatish",
  SOCIAL_ENGINEERING: "fishing / aldov sahifasi",
  UNWANTED_SOFTWARE: "keraksiz (zararli bo‘lishi mumkin) dastur",
  SOCIAL_ENGINEERING_EXTENDED_COVERAGE: "aldov sahifasi (kengaytirilgan ro‘yxat)",
};

/** Lokal belgilar va (bo'lsa) tashqi baza natijasidan umumiy holat. */
export function computeOverall(findings: Finding[], external: ExternalCheck | undefined, invalid = false): ScanOverall {
  if (external?.status === "checked" && (external.threats?.length ?? 0) > 0) return "known_malicious";
  if (invalid) return "invalid";
  if (findings.some((f) => f.severity === "high" || f.severity === "caution")) return "suspicious";
  return "no_known_signals";
}

/** Tashqi baza natijasini mavjud natijaga qo'shadi (yangi obyekt; lokal belgilar o'zgarmaydi). */
export function applyExternal(result: AnalysisResult, external: ExternalCheck): AnalysisResult {
  if (!result.scan) return result;
  const checked = external.status === "checked";
  const threats = external.threats ?? [];
  const extLimit =
    checked && external.scope === "host"
      ? `${external.provider}: faqat domen sahifasi tekshirildi (to‘liq havola emas). Bazada yo‘qligi xavf yo‘qligini isbotlamaydi.`
      : checked
        ? `${external.provider}: bazada ${threats.length ? "topildi" : "topilmadi"}. Bazada yo‘qligi xavf yo‘qligini isbotlamaydi — yangi saytlar hali ro‘yxatda bo‘lmasligi mumkin.`
        : null;
  const limitations = checked ? [extLimit as string, ...result.limitations.filter((l) => l !== LIMITATION_EXTERNAL_NOT_CHECKED && !l.startsWith(`${external.provider}:`))] : result.limitations;
  const details = result.details.map((d) =>
    d.label === "Obro‘ tekshiruvi" && checked
      ? { label: d.label, value: `${external.provider} (${external.scope === "host" ? "faqat domen" : "to‘liq havola"}): ${threats.length ? threats.map((t) => THREAT_LABEL[t] ?? t).join(", ") : "bazada topilmadi"}` }
      : d,
  );
  const invalid = result.scan.overall === "invalid";
  return { ...result, details, limitations, scan: { ...result.scan, external, overall: computeOverall(result.findings, external, invalid) } };
}

export function overallHeadline(result: AnalysisResult): string {
  const scan = result.scan;
  if (!scan) return "";
  const n = result.findings.filter((f) => f.severity !== "info").length;
  if (scan.overall === "known_malicious") return "Ma’lum xavfli manzil — tashqi bazada qayd etilgan";
  if (scan.overall === "invalid") return result.state === "insufficient" ? "Havola emas yoki noto‘g‘ri yozilgan" : "Tahlil bajarilmadi";
  if (scan.inputType === "qr-text" || scan.inputType === "qr-other" || scan.inputType === "qr-wifi") {
    if (scan.overall === "suspicious") return `QR ichida havola yo‘q, lekin ${n} ta shubhali belgi bor`;
    if (scan.extractedUrls?.length) return `QR matni ichida ${scan.extractedUrls.length} ta havola bor — alohida tekshiring`;
    return "QR ichida havola yo‘q";
  }
  if (scan.overall === "suspicious") return result.level === "high" ? `Ehtiyot bo‘ling — ${n} ta xavf belgisi` : `Diqqat qiling — ${n} ta shubhali belgi`;
  if (scan.overall === "unknown") return "Yetarli ma’lumot yo‘q";
  return "Jiddiy xavf belgisi topilmadi";
}

export function overallSummary(result: AnalysisResult): string {
  const scan = result.scan;
  if (!scan) return "";
  if (scan.overall === "known_malicious") return "Havolani ochmang. Bu xulosa tashqi xavf bazasidan olingan, lokal taxmin emas.";
  if (scan.overall === "invalid") return result.limitations[0] ?? "Manzilni to‘liq kiriting.";
  if (scan.overall === "suspicious") return "Bu hukm emas va foiz emas — manzil yozilishidagi aniq belgilar ro‘yxati.";
  if (scan.inputType !== "url" && scan.inputType !== "qr-url") return "QR mazmuni oddiy matn sifatida ko‘rsatildi; hech narsa ochilmadi.";
  return "Bu xavfsiz degani emas: sayt ochilmadi, uning kodi va yakuniy manzili tekshirilmadi.";
}

/** Natija uchun manbalar qatori: qaysi tekshiruv haqiqatan bajarilgani. */
export function sourceLine(result: AnalysisResult): { local: string; external: string } {
  const ext = result.scan?.external;
  const external =
    !ext || ext.status === "not_requested"
      ? "so‘ralmagan"
      : ext.status === "checked"
        ? `${ext.provider}${ext.scope === "host" ? " (faqat domen)" : ""}`
        : ext.status === "unconfigured"
          ? "ulanmagan"
          : ext.status === "blocked_sensitive"
            ? "maxfiy ma’lumot sababli yuborilmadi"
            : ext.status === "blocked_private"
              ? "ichki manzil — yuborilmadi"
              : ext.status === "rate_limited"
                ? "limit — tekshirilmadi"
                : "xato — tekshirilmadi";
  return { local: `Mahalliy qoidalar v${result.scan?.rulesVersion ?? result.engineVersion}`, external };
}

/** PDF va matnli hisobot uchun: faqat maskalangan ma'lumot, noaniqlik va manbalar bilan. */
export function scanReportText(result: AnalysisResult): string {
  const scan = result.scan;
  const lines: string[] = [];
  lines.push("Bu hisobot rasmiy xavfsizlik sertifikati, bank yoki davlat tasdig‘i EMAS. U havola yozilishidagi belgilar va (bo‘lsa) tashqi baza javobini qayd etadi.");
  lines.push("");
  lines.push(`Umumiy holat: ${overallHeadline(result)}`);
  lines.push(`Tahlil vaqti (UTC): ${result.generatedAt}`);
  if (scan) {
    lines.push(`Kiritilgan ma’lumot (maxfiy qismlar yashirilgan): ${scan.safeDisplay}`);
    if (scan.host) lines.push(`Sayt nomi: ${scan.host}${scan.hostUnicode && scan.hostUnicode !== scan.host ? ` (ko‘rinishi: ${scan.hostUnicode})` : ""}`);
    const src = sourceLine(result);
    lines.push(`Manbalar: ${src.local}; tashqi baza — ${src.external}${scan.external.checkedAt ? ` (${scan.external.checkedAt})` : ""}.`);
  }
  lines.push("");
  lines.push(result.findings.length ? "Topilgan belgilar:" : "Lokal qoidalar bo‘yicha belgi topilmadi.");
  result.findings.forEach((f, i) => {
    lines.push(`${i + 1}. [${f.severity === "high" ? "yuqori" : f.severity === "caution" ? "o‘rtacha" : "ma’lumot"}] ${f.title} (${f.ruleId})`);
    lines.push(`   Sabab: ${f.reason}`);
  });
  lines.push("");
  lines.push("Nima tekshirilmadi:");
  for (const l of result.limitations) lines.push(`- ${l}`);
  return lines.join("\n");
}
