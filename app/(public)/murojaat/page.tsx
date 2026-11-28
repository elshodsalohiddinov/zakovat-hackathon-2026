import type { Metadata } from "next";
import { Suspense } from "react";
import { Container, Skeleton } from "@/components/ui/basic";
import { ComplaintBuilder } from "@/features/complaints/ComplaintBuilder";

export const metadata: Metadata = { title: "Murojaat qoralamasi", description: "Dalillar asosida murojaat qoralamasini tuzing, tahrirlang va PDF ko‘rinishida yuklab oling. Avtomatik yuborilmaydi." };

export default function Page() {
  return (
    <Suspense
      fallback={
        <Container className="py-10">
          <Skeleton className="h-96" />
        </Container>
      }
    >
      <ComplaintBuilder />
    </Suspense>
  );
}
