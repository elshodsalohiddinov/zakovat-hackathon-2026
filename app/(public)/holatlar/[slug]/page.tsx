import type { Metadata } from "next";
import { ScenarioDetail } from "@/features/scenarios/ScenarioDetail";
import { DEFAULT_SCENARIOS } from "@/data/default-scenarios";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const scenario = DEFAULT_SCENARIOS.find((s) => s.slug === slug);
  return scenario ? { title: scenario.titleUz, description: scenario.descriptionUz } : { title: "Holat" };
}

export default function Page() {
  return <ScenarioDetail />;
}
