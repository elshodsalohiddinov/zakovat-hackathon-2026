import type { Metadata } from "next";
import { GuidePage } from "@/features/content/ContentPages";

export const metadata: Metadata = { title: "Qo‘llanma va savollar", description: "Bank kirimini mustaqil tekshirish, OTP kodni bermaslik, QR ni o‘qish, dalillarni saqlash bo‘yicha qisqa qo‘llanmalar." };

export default function Page() {
  return <GuidePage />;
}
