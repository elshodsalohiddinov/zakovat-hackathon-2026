import type { Metadata } from "next";
import { FeedbackAdmin } from "@/features/admin-catalog/AdminTools";

export const metadata: Metadata = { title: "Fikrlar" };

export default function Page() {
  return <FeedbackAdmin />;
}
