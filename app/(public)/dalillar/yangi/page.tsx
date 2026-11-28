import type { Metadata } from "next";
import { Suspense } from "react";
import { Container, Skeleton } from "@/components/ui/basic";
import { CaseWizard } from "@/features/cases/CaseWizard";

export const metadata: Metadata = { title: "Yangi ish", description: "Voqea, faktlar va dalillarni 4 bosqichda kiriting." };

export default function Page() {
  return (
    <Suspense
      fallback={
        <Container className="py-10">
          <Skeleton className="h-96" />
        </Container>
      }
    >
      <CaseWizard />
    </Suspense>
  );
}
