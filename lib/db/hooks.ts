"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/lib/db/db";
import type { Attachment, CaseRecord, ComplaintTemplate, Faq, Guide, RiskRule, Scenario, Source } from "@/types/domain";
import { DEFAULT_SCENARIOS } from "@/data/default-scenarios";
import { DEFAULT_RULES } from "@/data/default-rules";
import { DEFAULT_FAQS, DEFAULT_GUIDES, DEFAULT_SOURCES, DEFAULT_TEMPLATES } from "@/data/default-content";

// Katalog ma'lumotlari: IndexedDB yuklanguncha (yoki ishlamasa) boshlang'ich qiymatlar ko'rsatiladi.
// Admin demodagi o'zgarishlar shu brauzerda darhol aks etadi (useLiveQuery).

export function useScenarios(includeArchived = false): Scenario[] {
  const rows = useLiveQuery(() => db.scenarios.orderBy("sortOrder").toArray().catch(() => DEFAULT_SCENARIOS), []);
  const all = rows ?? DEFAULT_SCENARIOS;
  return includeArchived ? all : all.filter((s) => s.status === "active");
}

/** undefined = hali yuklanmoqda (admin qo'shgan holatlar uchun). */
export function useScenarioRows(): Scenario[] | undefined {
  return useLiveQuery(() => db.scenarios.orderBy("sortOrder").toArray().catch(() => DEFAULT_SCENARIOS), []);
}

export function useRules(): RiskRule[] {
  return useLiveQuery(() => db.rules.toArray().catch(() => DEFAULT_RULES), []) ?? DEFAULT_RULES;
}

export function useTemplates(): ComplaintTemplate[] {
  return useLiveQuery(() => db.templates.toArray().catch(() => DEFAULT_TEMPLATES), []) ?? DEFAULT_TEMPLATES;
}

export function useGuides(): Guide[] {
  return useLiveQuery(() => db.guides.orderBy("order").toArray().catch(() => DEFAULT_GUIDES), []) ?? DEFAULT_GUIDES;
}

export function useFaqs(): Faq[] {
  return useLiveQuery(() => db.faqs.orderBy("order").toArray().catch(() => DEFAULT_FAQS), []) ?? DEFAULT_FAQS;
}

export function useSources(): Source[] {
  return useLiveQuery(() => db.sources.toArray().catch(() => DEFAULT_SOURCES), []) ?? DEFAULT_SOURCES;
}

/** undefined = yuklanmoqda; "error" = brauzer xotirasi ishlamayapti. */
export function useCases(): CaseRecord[] | undefined | "error" {
  return useLiveQuery(
    () =>
      db.cases
        .orderBy("updatedAt")
        .reverse()
        .toArray()
        .catch(() => "error" as const),
    [],
  );
}

/** undefined = yuklanmoqda; null = topilmadi. */
export function useCase(id: string | undefined): CaseRecord | null | undefined {
  return useLiveQuery(async () => (id ? ((await db.cases.get(id).catch(() => undefined)) ?? null) : null), [id]);
}

export function useAttachments(caseId: string | undefined): Attachment[] {
  return useLiveQuery(() => (caseId ? db.attachments.where("caseId").equals(caseId).toArray().catch(() => []) : []), [caseId]) ?? [];
}

export function useAttachmentCounts(): Record<string, number> {
  return (
    useLiveQuery(async () => {
      const counts: Record<string, number> = {};
      try {
        // Faqat indeks kalitlari o'qiladi — fayl yozuvlari (blob) yuklanmaydi.
        const keys = (await db.attachments.orderBy("caseId").keys()) as string[];
        for (const k of keys) counts[k] = (counts[k] ?? 0) + 1;
      } catch {
        // xotira ishlamasa bo'sh qaytadi
      }
      return counts;
    }, []) ?? {}
  );
}

export function useSetting(key: string): string | undefined {
  return useLiveQuery(async () => (await db.settings.get(key).catch(() => undefined))?.value, [key]);
}
