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
      "Birinchi ish saqlanganda brauzerdan «doimiy saqlash» so‘raladi — aks holda joy tanqis bo‘lganda brauzer ma’lumotni o‘zi tozalashi mumkin.",
      "Telegram, Instagram kabi ilovalar ichidagi brauzerda ma’lumot ilova yopilganda o‘chishi mumkin. Ishlaringizni Chrome yoki Safari’da saqlang.",
    ],
  },
  {
    title: "Nima serverga yuboriladi va nima yuborilmaydi",
    items: [
      "Sukut bo‘yicha siz kiritgan matn, chek, QR rasm va boshqa fayllar hech qanday serverga yoki uchinchi tomon xizmatiga yuborilmaydi.",
      "Tekshiruvlar (xabar, havola, QR, chek solishtiruvi) brauzeringizda bajariladi.",
      "Kiritilgan havolalar ochilmaydi va ularga so‘rov yuborilmaydi.",
      "Kamera faqat «Kamerani yoqish» tugmasi bosilganda ishlaydi; kadrlar qurilmadan chiqmaydi va kod topilishi bilan kamera o‘chadi.",
      "AI sharhi (Google Gemini) — faqat siz rozilik belgilab tugmani bossangiz. Maskalangan nusxa DalilBox serveri orqali yuboriladi va DalilBox’da saqlanmaydi.",
      "Tashqi xavf bazasi (Google Web Risk) — faqat ulangan bo‘lsa va siz rozilik bilan tugmani bossangiz. Maxfiy qismli havola to‘liq yuborilmaydi (faqat domen), ichki manzillar umuman yuborilmaydi.",
    ],
  },
  {
    title: "Brauzerda ishlaydigan kutubxonalar",
    items: [
      "Dexie — IndexedDB bilan ishlash uchun.",
      "BarcodeDetector (brauzer o‘zida bo‘lsa) yoki jsQR — QR-kodni rasm yoki kamera kadridan o‘qish uchun.",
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
