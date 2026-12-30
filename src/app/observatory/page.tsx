import type { Metadata } from "next";
import Link from "next/link";
import { ArchiveList } from "@/components/ArchiveList";
import { ClassificationLabel } from "@/components/ClassificationLabel";
import { PageHeading } from "@/components/PageHeading";
import { getOverview, searchHabits } from "@/lib/archive";
import { parseState } from "@/lib/filters";
import { formatDate } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "The Observatory",
  description: "What the archive looks like from a distance: entries, acknowledgements and field notes, counted from the records.",
  alternates: { canonical: "/observatory" },
};

export default async function Observatory() {
  const [o, top] = await Promise.all([getOverview(), searchHabits(parseState(new URLSearchParams("sort=acknowledged")), 5)]);
  const admitted = top.items.filter((h) => h.acknowledgement_count > 0);
  const figures: [string, number][] = [["Entries on record", o.total], ["Contributed by visitors", o.total - o.curated], ["Times someone said “I do this too.”", o.acknowledgements], ["Field notes published", o.field_notes]];
  return (
    <div className="wrap">
      <PageHeading title="The Observatory" aside={o.last_documented ? `Last entry documented ${formatDate(o.last_documented)}` : undefined}>The archive from a distance. Every figure is counted from the records as this page loads.</PageHeading>
      <dl className="grid border-t border-ink sm:grid-cols-2 lg:grid-cols-4">
        {figures.map(([label, n]) => <div key={label} className="flex flex-col-reverse justify-end border-b border-stock py-6 pr-6"><dt className="mt-2 max-w-[20ch] text-small">{label}</dt><dd className="font-serif text-head tabular-nums">{n.toLocaleString("en-GB")}</dd></div>)}
      </dl>
      <section aria-labelledby="known" className="mt-20">
        <h2 id="known" className="mb-6 text-title">Most acknowledged</h2>
        {admitted.length ? <ArchiveList habits={admitted} showCount /> : <p className="max-w-[48ch] text-lead">Nobody has admitted to anything yet. <Link href="/familiarity" className="link">The Familiarity Test</Link> is a gentle place to start.</p>}
      </section>
      <div className="mt-20 grid gap-x-16 gap-y-16 lg:grid-cols-12">
        <section aria-labelledby="filed" className="lg:col-span-7">
          <h2 id="filed" className="mb-6 text-title">Where things are filed</h2>
          <table className="w-full border-t border-ink text-left">
            <thead className="text-small text-ink-soft"><tr><th scope="col" className="py-2 font-normal">Classification</th><th scope="col" className="py-2 text-right font-normal">Entries</th><th scope="col" className="py-2 text-right font-normal">Acknowledged</th></tr></thead>
            <tbody>{[...o.categories].sort((a, b) => b.count - a.count).map((c) => (
              <tr key={c.id} className="border-t border-stock"><th scope="row" className="py-2.5 font-serif text-lead font-normal"><ClassificationLabel code={c.code} name={c.name} slug={c.slug} className="!gap-3 !text-lead" /></th><td className="py-2.5 text-right font-mono text-small">{c.count}</td><td className="py-2.5 text-right font-mono text-small">{c.acknowledgements}</td></tr>
            ))}</tbody>
          </table>
        </section>
        <section aria-labelledby="themes" className="lg:col-span-5">
          <h2 id="themes" className="mb-6 text-title">Recurring themes</h2>
          <ul className="flex flex-wrap items-baseline gap-x-5 gap-y-1 border-t border-ink pt-4">
            {o.tags.filter((t) => t.count > 1).slice(0, 30).map((t) => <li key={t.tag}><Link href={`/index?tags=${encodeURIComponent(t.tag)}`} className="inline-block py-1 font-serif text-lead hover:text-red">{t.tag} <span className="font-mono text-meta text-ink-soft">{t.count}</span></Link></li>)}
          </ul>
        </section>
      </div>
    </div>
  );
}
