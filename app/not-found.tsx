import type { Metadata } from "next";
import { Compass } from "lucide-react";
import { PublicShell } from "@/components/layout/PublicShell";
import { ButtonLink, Container, EmptyState } from "@/components/ui/basic";

export const metadata: Metadata = { title: "Sahifa topilmadi" };

export default function NotFound() {
  return (
    <PublicShell>
      <Container className="py-16">
        <EmptyState
          icon={<Compass className="size-6" aria-hidden />}
          title="Bunday sahifa topilmadi"
          text="Manzil noto‘g‘ri yozilgan yoki sahifa ko‘chirilgan bo‘lishi mumkin."
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <ButtonLink href="/" data-testid="nf-home">
                Bosh sahifa
              </ButtonLink>
              <ButtonLink href="/holatlar" variant="outline" data-testid="nf-scenarios">
                Holatlar
              </ButtonLink>
            </div>
          }
        />
      </Container>
    </PublicShell>
  );
}
