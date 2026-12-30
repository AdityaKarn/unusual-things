import type { Metadata } from "next";
import Link from "next/link";
import { ClassMark } from "@/components/ClassMark";
import { PageHeading } from "@/components/PageHeading";
import { getOverview } from "@/lib/archive";
import { plural } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Classifications",
  description: "The categories used to file unusual habits, from domestic rituals to childhood remnants.",
  alternates: { canonical: "/classifications" },
};

export default async function Classifications() {
  const { categories } = await getOverview();
  return (
    <div className="wrap">
      <PageHeading title="Classifications">Every habit is filed in one place, even the ones that object to it.</PageHeading>
      <ul className="border-t border-ink">
        {categories.map((c) => (
          <li key={c.id} className="group relative grid grid-cols-[2.5rem_1fr_auto] items-baseline gap-x-4 gap-y-2 border-b border-stock py-7 md:grid-cols-[5.5rem_minmax(0,6fr)_minmax(0,5fr)_7rem] md:gap-x-6">
            <span className="flex items-center gap-3 self-start pt-1.5 transition-colors duration-200 group-hover:text-red"><ClassMark code={c.code} className="size-8 md:size-9" /><span className="font-mono text-meta max-md:hidden">{c.code}</span></span>
            <h2 className="text-title"><Link href={`/classifications/${c.slug}`} className="row-link transition-colors duration-200 group-hover:text-red">{c.name}</Link></h2>
            <p className="col-span-2 col-start-2 row-start-2 max-w-[52ch] text-ink-soft md:col-span-1 md:col-start-3 md:row-start-1">{c.description}</p>
            <span className="meta text-right max-md:col-start-3 max-md:row-start-1">{plural(c.count, "entry", "entries")}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
