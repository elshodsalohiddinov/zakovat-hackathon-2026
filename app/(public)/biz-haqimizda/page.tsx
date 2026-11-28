import type { Metadata } from "next";
import { Callout, Card, Container, PageHeader } from "@/components/ui/basic";
import { FeedbackForm } from "@/features/content/ContentPages";

export const metadata: Metadata = { title: "Biz haqimizda", description: "DalilBox — Zakovat Hackaton 2026 ishtirokchilari yaratgan MVP: maqsad, cheklovlar va rivojlanish rejasi." };

export default function Page() {
  return (
    <Container className="py-8 sm:py-10">
      <PageHeader eyebrow="Loyiha haqida" title="DalilBox nima va nima emas" text="Zakovat Hackaton 2026 ishtirokchilari tomonidan yaratilgan MVP (minimal ishlaydigan mahsulot)." />
      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <Card>
          <h2 className="text-lg font-bold">Qanday muammoni hal qilamiz</h2>
          <p className="mt-2 text-[15px] text-ink/90">
            Onlayn xarid yoki sotuvda muammo chiqqanda odamlar ko‘pincha nima bo‘lganini tartibli ko‘rsata olmaydi: skrinshotlar tarqoq, sanalar esda yo‘q, murojaatni qanday yozish noma’lum. DalilBox shubhali belgilarni tushuntiradi, dalillarni bir joyga yig‘adi va murojaat qoralamasini tayyorlashga yordam beradi.
          </p>
        </Card>
        <Card>
          <h2 className="text-lg font-bold">Foydalanish chegaralari</h2>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-[15px] text-ink/90">
            <li>Bank, to‘lov tizimi yoki davlat organining rasmiy hamkori emas.</li>
            <li>To‘lovni tasdiqlamaydi va chek haqiqiyligini aniqlamaydi.</li>
            <li>Kimningdir firibgar ekanini aniqlamaydi — faqat matndagi belgilarni ko‘rsatadi.</li>
            <li>Huquqiy yoki moliyaviy maslahat bermaydi, murojaatni yubormaydi.</li>
            <li>Foydalanuvchi akkauntlari va markaziy ma’lumotlar bazasi yo‘q.</li>
          </ul>
        </Card>
        <Card>
          <h2 className="text-lg font-bold">Ko‘zlangan rivojlanish</h2>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-[15px] text-ink/90">
            <li>Xavfsiz login va qurilmalararo sinxronlash (foydalanuvchi roziligi bilan).</li>
            <li>Sotuvchilar uchun to‘lov provayderlari bilan rasmiy integratsiya — faqat shartnoma va ruxsat asosida.</li>
            <li>Rus tilidagi interfeys.</li>
            <li>Chek rasmidan matnni brauzer ichida o‘qish (OCR).</li>
          </ul>
          <p className="mt-2 text-sm text-muted">Bularning hech biri hozir ishlamaydi — bu reja, va’da emas.</p>
        </Card>
        <Card>
          <h2 className="text-lg font-bold">Jamoa va vositalar</h2>
          <dl className="mt-2 space-y-2 text-[15px]">
            <div>
              <dt className="font-semibold">Jamoa a’zolari</dt>
              <dd className="text-muted">Kiritilishi kerak (ro‘yxatdan o‘tgan tarkib bo‘yicha).</dd>
            </div>
            <div>
              <dt className="font-semibold">Oliy ta’lim muassasasi</dt>
              <dd className="text-muted">Kiritilishi kerak.</dd>
            </div>
            <div>
              <dt className="font-semibold">Sun’iy intellektdan foydalanish</dt>
              <dd className="text-ink/90">Loyiha kodi va matnlari Claude Code (Anthropic) AI yordamchisi bilan yozilgan va jamoa tomonidan tekshiriladi. Saytning o‘zi foydalanuvchi matnini AI xizmatiga yubormaydi.</dd>
            </div>
            <div>
              <dt className="font-semibold">Texnologiyalar</dt>
              <dd className="text-ink/90">Next.js, TypeScript, Tailwind CSS, Dexie (IndexedDB), pdf-lib, jsQR.</dd>
            </div>
          </dl>
        </Card>
      </div>
      <Callout tone="neutral" className="mt-4" title="Aloqa">
        Tasdiqlangan aloqa kanali hali ko‘rsatilmagan. Jamoa uni qo‘shgach, shu yerda paydo bo‘ladi.
      </Callout>
      <div className="mt-4">
        <FeedbackForm />
      </div>
    </Container>
  );
}
