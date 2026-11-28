import type { Metadata } from "next";
import { TestLab } from "@/features/admin-catalog/AdminTools";

export const metadata: Metadata = { title: "Test laboratoriyasi" };

export default function Page() {
  return <TestLab />;
}
