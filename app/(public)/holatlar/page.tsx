import type { Metadata } from "next";
import { ScenarioCatalog } from "@/features/scenarios/ScenarioCatalog";

export const metadata: Metadata = {
  title: "Holatlar katalogi",
  description: "Onlayn xarid va sotuvdagi 10 ta keng tarqalgan muammo: nimani tekshirish, qaysi dalillarni yig‘ish va keyin nima qilish.",
};

export default function Page() {
  return <ScenarioCatalog />;
}
