import type { Metadata } from "next";
import { ComplaintBuilder } from "@/features/complaints/ComplaintBuilder";

export const metadata: Metadata = { title: "Murojaat qoralamasi", description: "Dalillar asosida murojaat qoralamasini tuzing, tahrirlang va PDF ko‘rinishida yuklab oling. Avtomatik yuborilmaydi." };

// ?case= serverda o'qiladi (Suspense/useSearchParams almashinuvisiz — CLS yo'q).
export default async function Page({ searchParams }: { searchParams: Promise<{ case?: string }> }) {
  const { case: caseId } = await searchParams;
  return <ComplaintBuilder initialCase={(caseId ?? "").replace(/[^A-Za-z0-9_-]/g, "").slice(0, 80)} />;
}
