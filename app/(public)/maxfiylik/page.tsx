import type { Metadata } from "next";
import { Card, Container, PageHeader } from "@/components/ui/basic";
import { PrivacyActions } from "@/features/content/ContentPages";

export const metadata: Metadata = { title: "Maxfiylik", description: "DalilBox ma’lumotlarni qanday saqlaydi: faqat shu qurilmada, serverga yubormasdan." };

const SECTIONS: { title: string; items: string[] }[] = [
  {
    title: "Ma’lumot qayerda saqlanadi",
    items: [
      "Ishlar, dalil fayllari, murojaat qoralamalari va sozlamalar faqat shu qurilmadagi brauzeringizning IndexedDB xotirasida saqlanadi.",
      "Yangi ish ustasida yozayotgan matningiz yo‘qolmasligi uchun vaqtincha brauzerning localStorage xotirasida turadi va ish saqlangach o‘chiriladi.",
      "Rang rejimi tanlovi (avtomatik, yorug‘ yoki qorong‘i) localStorage’da «dalilbox:theme» kaliti bilan saqlanadi. Bu shaxsiy ma’lumot emas.",
      "Saytda ro‘yxatdan o‘tish, login va bulutli sinxronlash yo‘q.",
    ],
  },
  {
    title: "Nima serverga yuborilmaydi",
    items: [
      "Siz kiritgan matn, chek, QR rasm va boshqa fayllar hech qanday serverga yoki uchinchi tomon xizmatiga yuborilmaydi.",
      "Tekshiruvlar (xabar, havola, QR, chek solishtiruvi) to‘liq brauzeringizda bajariladi.",
      "Kiritilgan havolalar ochilmaydi va ularga so‘rov yuborilmaydi.",
      "Matnlaringiz sun’iy intellekt xizmatiga yuborilmaydi.",
    ],
  },
  {
    title: "Brauzerda ishlaydigan kutubxonalar",
    items: [
      "Dexie — IndexedDB bilan ishlash uchun.",
      "jsQR — QR-kodni rasm piksellaridan o‘qish uchun.",
      "pdf-lib va DejaVu Sans shrifti — PDF ni brauzerda yaratish uchun (shrift shu saytning o‘zidan yuklanadi).",
      "Bu kutubxonalar ma’lumotingizni tashqariga yubormaydi.",
    ],
  },
  {
    title: "Cookie va kuzatuv",
    items: ["Sayt o‘z cookie fayllarini qo‘ymaydi va analitika yoki reklama kuzatuvchilaridan foydalanmaydi.", "Sayt joylashtirilgan hosting xizmati texnik so‘rov jurnallarini (masalan, IP-manzil) o‘z qoidalariga ko‘ra yuritishi mumkin — bu DalilBox nazoratida emas."],
  },
  {
    title: "Nimalarni bilishingiz kerak",
    items: [
      "Brauzer ma’lumotlarini tozalasangiz yoki brauzerni o‘chirsangiz, ishlaringiz ham o‘chadi. Zaxira nusxa (eksport) oling.",
      "Qurilmalararo sinxronlash yo‘q: boshqa telefonda ishlaringiz ko‘rinmaydi. Ko‘chirish uchun eksport va importdan foydalaning.",
      "Eksport fayli shifrlanmagan va shaxsiy ma’lumotlaringizni o‘z ichiga oladi — uni ehtiyot qilib saqlang.",
      "Umumiy kompyuterda ishlagan bo‘lsangiz, ishni tugatgach ma’lumotlarni o‘chiring.",
      "Namoyish (video, taqdimot) paytida haqiqiy shaxsiy ma’lumotlarni ko‘rsatmang — «NAMUNA» ma’lumotlardan foydalaning.",
      "SMS kod, PIN, CVV va bank parolini bu saytga hech qachon kiritmang — sayt ularni so‘ramaydi.",
    ],
  },
];

export default function Page() {
  return (
    <Container className="py-8 sm:py-10">
      <PageHeader eyebrow="Maxfiylik" title="Ma’lumotlaringiz qurilmangizda qoladi" text="Bu sahifa sayt amalda qanday ishlashini tasvirlaydi. Kelajakda server qo‘shilsa, bu matn yangilanadi." />
      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        {SECTIONS.map((s) => (
          <Card key={s.title}>
            <h2 className="text-lg font-bold">{s.title}</h2>
            <ul className="mt-3 list-disc space-y-1.5 pl-5 text-[15px] text-ink/90">
              {s.items.map((i) => (
                <li key={i}>{i}</li>
              ))}
            </ul>
          </Card>
        ))}
        <PrivacyActions />
      </div>
    </Container>
  );
}
