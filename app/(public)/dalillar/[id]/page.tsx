import type { Metadata } from "next";
import { Suspense } from "react";
import { Container, Skeleton } from "@/components/ui/basic";
import { CaseDetail } from "@/features/cases/CaseDetail";

export const metadata: Metadata = { title: "Ish tafsiloti", robots: { index: false } };

export default function Page() {
  return (
    <Suspense
      fallback={
        <Container className="py-10">
          <Skeleton className="h-96" />
        </Container>
      }
    >
      <CaseDetail />
    </Suspense>
  );
}
