import type { Metadata } from "next";
import { FamiliarityTest } from "@/components/FamiliarityTest";
import { getRandom } from "@/lib/archive";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "The Familiarity Test",
  description: "Twelve habits from the archive. Say which ones are yours. There are no types, scores or star signs.",
  alternates: { canonical: "/familiarity" },
};

export default async function Familiarity() {
  return <FamiliarityTest habits={await getRandom(12)} />;
}
