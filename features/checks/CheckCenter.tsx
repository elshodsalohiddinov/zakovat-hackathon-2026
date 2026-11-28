"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Link2, Lock, MessageSquareText, Receipt } from "lucide-react";
import { Callout, Card, Container, PageHeader } from "@/components/ui/basic";
import { Tabs } from "@/components/ui/overlay";
import { ReceiptCheck } from "@/features/checks/ReceiptCheck";
import { UrlQrCheck } from "@/features/checks/UrlQrCheck";
import { MessageCheck } from "@/features/checks/MessageCheck";

const TABS = [
  { id: "chek", label: "To‘lov cheki", icon: <Receipt className="size-4" aria-hidden /> },
  { id: "havola", label: "Havola va QR", icon: <Link2 className="size-4" aria-hidden /> },
  { id: "xabar", label: "SMS / xabar", icon: <MessageSquareText className="size-4" aria-hidden /> },
];

const CHECKLIST: Record<string, string[]> = {
  chek: ["Bank ilovasini o‘zingiz oching", "Kirim summasi va vaqtini solishtiring", "Kirim ko‘rinmaguncha mahsulotni topshirmang", "Chek va yozishmani saqlab qo‘ying"],
  havola: ["Sayt nomini (hostname) harfma-harf o‘qing", "Qisqartirilgan havolani ochmang", ".apk fayllarni o‘rnatmang", "Karta ma’lumotini notanish saytga kiritmang"],
  xabar: ["Kod, PIN va CVV ni hech kimga aytmang", "Shoshiltirishsa — to‘xtang", "Tanishingizga qo‘ng‘iroq qilib tasdiqlang", "Xabarni o‘chirmang, skrinshot oling"],
};

export function CheckCenter() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const raw = params.get("tab");
  const tab = TABS.some((t) => t.id === raw) ? (raw as string) : "chek";

  return (
    <Container className="py-8 sm:py-10">
      <PageHeader eyebrow="Mustaqil tekshiruv" title="Tekshiruv markazi" text="Chek ma’lumotlarini solishtiring, havola yoki QR ichidagi manzilni ochmasdan ko‘ring, shubhali xabardagi belgilarni tushuning." />
      <div className="mt-6">
        <Tabs tabs={TABS} active={tab} label="Tekshiruv turi" onChange={(id) => router.replace(`${pathname}?tab=${id}`, { scroll: false })} />
      </div>
      <div className="mt-5 grid gap-6 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-8" role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
          {tab === "chek" && <ReceiptCheck />}
          {tab === "havola" && <UrlQrCheck />}
          {tab === "xabar" && <MessageCheck />}
        </div>
        <aside className="space-y-4 lg:col-span-4">
          <Card>
            <h2 className="font-bold">Shu tekshiruv uchun eslatma</h2>
            <ul className="mt-3 space-y-2 text-sm">
              {CHECKLIST[tab].map((c) => (
                <li key={c} className="flex gap-2">
                  <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-primary" aria-hidden />
                  {c}
                </li>
              ))}
            </ul>
          </Card>
          <Callout tone="warning" title="Bank tasdiqlamaydi">
            DalilBox bank bilan ulanmagan. Natija faqat siz kiritgan ma’lumot va matndagi belgilarga asoslanadi — bu firibgarlik ehtimoli foizi emas.
          </Callout>
          <Card>
            <div className="flex items-center gap-2 font-bold">
              <Lock className="size-4 text-primary" aria-hidden /> Maxfiylik
            </div>
            <p className="mt-2 text-sm text-muted">Fayl va matnlar serverga yuborilmaydi. Saqlasangiz, ular faqat shu qurilmadagi brauzeringizda turadi.</p>
          </Card>
        </aside>
      </div>
    </Container>
  );
}
