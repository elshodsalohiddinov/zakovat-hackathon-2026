import type { Metadata } from "next";
import { Suspense } from "react";
import { Container, Skeleton } from "@/components/ui/basic";
import { CheckCenter } from "@/features/checks/CheckCenter";

export const metadata: Metadata = {
  title: "Tekshiruv markazi",
  description: "To‘lov cheki ma’lumotlarini solishtirish, havola va QR ni ochmasdan ko‘rish, shubhali xabardagi belgilarni tushunish. Bank tasdig‘i emas.",
};

export default function Page() {
  return (
    <Suspense
      fallback={
        <Container className="py-10">
          <Skeleton className="h-96" />
        </Container>
      }
    >
      <CheckCenter />
    </Suspense>
  );
}
