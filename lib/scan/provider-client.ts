// Brauzer tomoni: tashqi baza holati va qo'lda (rozilik bilan) so'rov. Faqat o'z serverimizga murojaat qilinadi.
import type { ExternalCheck } from "@/types/domain";

export interface ReputationStatus {
  provider: string;
  configured: boolean;
}

let statusPromise: Promise<ReputationStatus | null> | null = null;

export function fetchReputationStatus(): Promise<ReputationStatus | null> {
  statusPromise ??= fetch("/api/scan/reputation", { cache: "no-store" })
    .then((r) => (r.ok ? (r.json() as Promise<ReputationStatus>) : null))
    .catch(() => null);
  return statusPromise;
}

const STATUSES: ExternalCheck["status"][] = ["not_requested", "blocked_sensitive", "blocked_private", "unconfigured", "checked", "failed", "rate_limited"];

export async function requestReputation(url: string, scope: "full" | "host", signal?: AbortSignal): Promise<ExternalCheck> {
  try {
    const res = await fetch("/api/scan/reputation", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ consent: true, url, scope }),
      signal,
      cache: "no-store",
    });
    const json = (await res.json().catch(() => null)) as ExternalCheck | null;
    if (json && STATUSES.includes(json.status)) return json;
    return { status: "failed", message: "Tashqi baza javobi tushunarsiz." };
  } catch (e) {
    if ((e as { name?: string }).name === "AbortError") return { status: "not_requested", message: "So‘rov bekor qilindi." };
    return { status: "failed", message: "Server bilan aloqa bo‘lmadi." };
  }
}
