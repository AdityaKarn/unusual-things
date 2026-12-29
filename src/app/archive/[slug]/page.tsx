import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AcknowledgementButton } from "@/components/AcknowledgementButton";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { ClassificationLabel } from "@/components/ClassificationLabel";
import { FieldNoteForm } from "@/components/FieldNoteForm";
import { FieldNoteList } from "@/components/FieldNoteList";
import { ReportButton } from "@/components/ReportButton";
import { ShareLinks } from "@/components/ShareLinks";
import { gated, getHabit } from "@/lib/archive";
import { clip, formatDate } from "@/lib/format";
import { issueFormToken, visitorHash } from "@/lib/visitor";

type Props = PageProps<"/archive/[slug]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const record = await getHabit((await params).slug);
  if (!record) return {};
  const { habit } = record;
  const url = `/index/${habit.slug}`;
  const description = clip(habit.description, 155);
  const image = { url: `${url}/opengraph-image`, width: 1200, height: 630, alt: `${habit.archive_number}: ${habit.title}` };
  return {
    title: habit.title, description, alternates: { canonical: url },
    openGraph: { type: "article", title: habit.title, description, url, siteName: "The Index of Unusual Habits", images: [image] },
    twitter: { card: "summary_large_image", title: habit.title, description, images: [image] },
  };
}

function Datum({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className="border-t border-stock py-2.5"><dt className="text-small text-ink-soft">{label}</dt><dd className="font-mono text-[0.85rem]">{children}</dd></div>;
}

export default async function HabitRecord({ params }: Props) {
  const record = await getHabit((await params).slug);
  if (!record) notFound();
  const { habit, notes, related } = record;
  const visitor = await visitorHash({ create: false });
  const mine = visitor ? await gated<string[]>("visitor_acknowledgements", { p_visitor: visitor, p_habits: [habit.id] }) : [];
  const token = issueFormToken();

  return (
    <div className="wrap">
      <Breadcrumbs trail={[["Index", "/index"], [habit.category_name, `/classifications/${habit.category_slug}`], [habit.archive_number]]} />
      <article className="mt-10 grid gap-x-10 gap-y-12 lg:mt-16 lg:grid-cols-12">
        <header className="lg:col-span-9 lg:col-start-4">
          <p className="meta mb-6 text-ink">{habit.archive_number}</p>
          <h1 className="text-display">{habit.title}</h1>
        </header>

        <aside aria-label="Record details" className="lg:col-span-3 lg:row-start-2">
          <dl className="grid grid-cols-2 gap-x-6 border-b border-stock lg:sticky lg:top-8 lg:grid-cols-1">
            <Datum label="Classification"><Link href={`/classifications/${habit.category_slug}`} className="link">{habit.category_name}</Link></Datum>
            <Datum label="Documented"><time dateTime={habit.approved_at}>{formatDate(habit.approved_at)}</time></Datum>
            <Datum label={habit.is_curated ? "Origin" : "Contributed by"}>{habit.is_curated ? "Curated by the studio" : habit.contributor_alias ?? "Anonymous"}</Datum>
            <Datum label="Tags">
              {habit.tags.length ? <ul className="flex flex-wrap gap-x-3">{habit.tags.map((t) => <li key={t}><Link href={`/index?tags=${encodeURIComponent(t)}`} className="link">{t}</Link></li>)}</ul> : "None"}
            </Datum>
          </dl>
        </aside>

        <div className="lg:col-span-7 lg:col-start-4 lg:row-start-2">
          <p className="whitespace-pre-line break-words font-serif text-[clamp(1.4rem,1.15rem+1vw,1.9rem)] leading-[1.42]">{habit.description}</p>
          <div className="mt-12"><AcknowledgementButton key={habit.id} habitId={habit.id} initialCount={habit.acknowledgement_count} initialOn={mine.includes(habit.id)} /></div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-x-8">
            <ShareLinks title={habit.title} />
            <ReportButton habitId={habit.id} token={token} label="Report this entry" />
          </div>
          <section aria-labelledby="notes" className="mt-16">
            <h2 id="notes" className="text-title">Field notes</h2>
            <FieldNoteList notes={notes} token={token} />
            <FieldNoteForm key={habit.id} habitId={habit.id} token={token} />
          </section>
        </div>
      </article>

      {related.length > 0 && (
        <section aria-labelledby="related" className="mt-24">
          <h2 id="related" className="text-title">Related peculiarities</h2>
          <ul className="mt-7 grid border-t border-ink sm:grid-cols-2 lg:grid-cols-4 lg:divide-x lg:divide-stock">
            {related.map((r) => (
              <li key={r.id} className="group relative border-b border-stock py-6 transition-colors duration-200 hover:bg-stock-soft sm:px-5 lg:first:pl-0">
                <p className="meta">{r.archive_number}</p>
                <h3 className="mb-6 mt-2 text-entry"><Link href={`/index/${r.slug}`} className="row-link">{r.title}</Link></h3>
                <ClassificationLabel code={r.category_code} name={r.category_name} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
