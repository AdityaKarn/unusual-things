import type { Metadata } from "next";
import { getRandom } from "@/lib/archive";
import { RandomPage } from "@/components/RandomPage";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "A random entry",
  description: "One unusual habit, drawn at random from the archive.",
  alternates: { canonical: "/random" },
};

export default async function Random() {
  const [habit] = await getRandom(1);
  return <RandomPage initial={habit ?? null} />;
}
