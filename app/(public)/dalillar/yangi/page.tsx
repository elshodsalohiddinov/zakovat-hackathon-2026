import type { Metadata } from "next";
import { CaseWizard } from "@/features/cases/CaseWizard";

export const metadata: Metadata = { title: "Yangi ish", description: "Voqea, faktlar va dalillarni 4 bosqichda kiriting." };

// ?holat= yoki ?scenario= serverda o'qiladi (Suspense/useSearchParams almashinuvisiz).
export default async function Page({ searchParams }: { searchParams: Promise<{ holat?: string; scenario?: string }> }) {
  const { holat, scenario } = await searchParams;
  const slug = (holat ?? scenario ?? "").replace(/[^a-z0-9-]/g, "").slice(0, 60);
  return <CaseWizard preselect={slug} />;
}
