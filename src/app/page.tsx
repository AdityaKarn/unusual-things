import Link from "next/link";
import { ArchiveList } from "@/components/ArchiveList";
import { ClassificationLabel } from "@/components/ClassificationLabel";
import { RandomDiscovery } from "@/components/RandomEntry";
import { getFeatured, getOverview, getRandom, searchHabits } from "@/lib/archive";
import type { Habit } from "@/lib/archive/types";
import { parseState } from "@/lib/filters";
import { indexHeading, plural } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata = { alternates: { canonical: "/" } };

/** A page from the back of the book: sixteen real entries, alphabetised as an index would. */
function BackOfTheBook({ habits }: { habits: Habit[] }) {
  const lines = habits.map((h) => ({ ...h, heading: indexHeading(h.title) })).sort((a, b) => a.heading.localeCompare(b.heading, "en"));
  return (
    <nav aria-label="A few entries from the index">
      <ul className="border-t border-ink pt-3">
        {lines.map((h, i) => {
          const letter = h.heading[0].toUpperCase();
          const first = i === 0 || lines[i - 1].heading[0].toUpperCase() !== letter;
          return (
            <li key={h.id} className={`grid grid-cols-[1.4rem_1fr] ${i >= 9 ? "max-lg:hidden" : ""}`}>
              <span aria-hidden className="font-serif text-[1.02rem] leading-7 text-red">{first ? letter : ""}</span>
              <Link href={`/index/${h.slug}`} className="group flex min-w-0 items-baseline gap-2 py-[0.2rem] leading-snug hover:text-red max-lg:py-1.5">
                <span className="truncate font-serif text-[1.02rem]">{h.heading}</span>
                <span aria-hidden className="min-w-4 flex-1 border-b border-dotted border-sage" />
                <span className="font-mono text-meta text-ink-soft group-hover:text-red"><span className="sr-only">, entry </span>{h.archive_number.slice(3)}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export default async function Home() {
  const [overview, featured, recent, sample] = await Promise.all([
    getOverview(), getFeatured(), searchHabits(parseState(new URLSearchParams()), 6), getRandom(16),
  ]);

  return (
    <>
      <section className="wrap grid gap-x-10 gap-y-14 pb-20 pt-10 md:pt-16 lg:grid-cols-12 lg:pb-28 lg:pt-20">
        <div className="lg:col-span-8 xl:pr-10">
          <h1 className="text-display">
            You are probably{" "}
            <span className="relative inline-block">not the only
              <svg aria-hidden viewBox="0 0 300 16" preserveAspectRatio="none" className="drawn absolute -bottom-[0.06em] left-0 h-[0.14em] w-full overflow-visible" fill="none" stroke="var(--color-red)" strokeWidth="3" strokeLinecap="round">
                <path vectorEffect="non-scaling-stroke" d="M2 9C60 3 122 12 181 6s86-3 117 1" />
              </svg>
            </span>{" "}
            person who does that.
          </h1>
          <p className="mt-9 max-w-[46ch] text-lead">An ongoing index of peculiar habits, private rituals and oddly specific behaviours shared by ordinary people.</p>
          <div className="mt-9 flex flex-wrap items-center gap-x-7 gap-y-4">
            <Link href="/index" className="button">Explore the index</Link>
            <Link href="/submit" className="link py-2">Document a habit</Link>
          </div>
        </div>
        <div className="lg:col-span-4 lg:pt-3">{sample.length > 0 && <BackOfTheBook habits={sample} />}</div>
      </section>

      {featured && (
        <section aria-labelledby="featured" className="wrap">
          <div className="grid gap-x-10 gap-y-6 border-t border-ink pt-6 lg:grid-cols-12">
            <div className="lg:col-span-3">
              <h2 id="featured" className="font-sans text-body font-medium tracking-normal">Featured observation</h2>
              <p className="meta mt-3 text-ink">{featured.archive_number}</p>
              <ClassificationLabel code={featured.category_code} name={featured.category_name} slug={featured.category_slug} />
            </div>
            <div className="lg:col-span-9">
              <h3 className="text-head"><Link href={`/index/${featured.slug}`} className="transition-colors duration-200 hover:text-red">{featured.title}</Link></h3>
              <p className="mt-6 max-w-[54ch] font-serif text-[clamp(1.25rem,1.1rem+0.7vw,1.65rem)] leading-normal">{featured.description}</p>
              <p className="mt-6"><Link href={`/index/${featured.slug}`} className="link">Read the full entry</Link></p>
            </div>
          </div>
        </section>
      )}

      <RandomDiscovery />

      <section aria-labelledby="recent" className="wrap mt-20 lg:mt-28">
        <div className="mb-8 flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2">
          <h2 id="recent" className="text-title">Recently documented</h2>
          <Link href="/index" className="link">See all {plural(overview.total, "entry", "entries")}</Link>
        </div>
        <ArchiveList habits={recent.items} />
      </section>

      <section aria-labelledby="classes" className="wrap mt-24 lg:mt-32">
        <h2 id="classes" className="text-title">Classifications</h2>
        <ul className="mt-8 grid border-t border-ink md:grid-cols-2 md:gap-x-10">
          {overview.categories.map((c) => (
            <li key={c.id} className="border-b border-stock">
              <Link href={`/classifications/${c.slug}`} className="group flex items-baseline gap-4 py-3.5 transition-colors duration-200 hover:text-red">
                <span className="w-9 font-mono text-meta text-ink-soft">{c.code}</span>
                <span className="flex-1 font-serif text-entry">{c.name}</span>
                <span className="font-mono text-meta">{c.count}<span className="sr-only"> {c.count === 1 ? "entry" : "entries"}</span></span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="contribute" className="wrap mt-24 lg:mt-36">
        <div className="grid gap-x-10 gap-y-8 lg:grid-cols-12">
          <h2 id="contribute" className="text-head lg:col-span-7">Surely you do something peculiar.</h2>
          <div className="lg:col-span-5 lg:pt-3">
            <p className="max-w-[42ch] text-lead">Document a small behaviour, a private ritual or something you thought was only yours.</p>
            <Link href="/submit" className="button mt-7">Add to the index <span aria-hidden className="arrow arrow-up">↗</span></Link>
            <p className="mt-6 text-small">Not sure which ones are yours? <Link href="/familiarity" className="link">Take the Familiarity Test</Link>.</p>
          </div>
        </div>
      </section>
    </>
  );
}
