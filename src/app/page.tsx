import { Fragment } from "react";
import Link from "next/link";
import { ArchiveList } from "@/components/ArchiveList";
import { ArchiveNumber } from "@/components/ArchiveNumber";
import { ClassificationCabinet } from "@/components/ClassificationCabinet";
import { ClassStamp } from "@/components/ClassStamp";
import { RandomDiscovery } from "@/components/RandomEntry";
import { getFeatured, getOverview, getRandom, searchHabits } from "@/lib/archive";
import type { Habit } from "@/lib/archive/types";
import { parseState } from "@/lib/filters";
import { formatDate, plural } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata = { alternates: { canonical: "/" } };

/** Today's featured record, laid out as an open catalogue card with notes in the margin. */
function Featured({ habit }: { habit: Habit }) {
  return (
    <section aria-labelledby="featured" className="wrap mt-14 lg:mt-20">
      <div className="grid gap-x-10 gap-y-7 border-t border-ink pt-5 lg:grid-cols-12">
        <div className="flex flex-wrap items-start justify-between gap-6 lg:col-span-3 lg:flex-col lg:justify-start lg:gap-8">
          <div>
            <h2 id="featured" className="font-sans text-body font-medium tracking-normal">Featured observation</h2>
            <p className="mt-2"><ArchiveNumber value={habit.archive_number} size="large" /></p>
          </div>
          <ClassStamp code={habit.category_code} name={habit.category_name} className="ml-1 mr-2 lg:ml-2 lg:mt-1" />
        </div>
        <div className="lg:col-span-9">
          <h3 className="text-head"><Link href={`/index/${habit.slug}`} className="transition-colors duration-200 hover:text-red">{habit.title}</Link></h3>
          <div className="mt-7 grid gap-x-10 gap-y-7 lg:grid-cols-9">
            <div className="lg:col-span-6">
              <p className="max-w-[46ch] font-serif text-[clamp(1.3rem,1.15rem+0.7vw,1.7rem)] leading-[1.42]">{habit.description}</p>
              <p className="mt-6"><Link href={`/index/${habit.slug}`} className="link py-2">Read the full entry</Link></p>
            </div>
            <div className="marginal border-l border-red pl-4 text-body lg:col-span-3 lg:self-start">
              <p>{habit.is_curated ? "Curated by the studio" : `Contributed by ${habit.contributor_alias ?? "a visitor"}`}, {formatDate(habit.approved_at)}.</p>
              {habit.tags.length > 0 && (
                <p className="mt-2">See also {habit.tags.map((t, i) => (
                  <Fragment key={t}>{i > 0 && (i === habit.tags.length - 1 ? " and " : ", ")}<Link href={`/index?tags=${encodeURIComponent(t)}`} className="underline decoration-1 underline-offset-4 hover:text-ink">{t}</Link></Fragment>
                ))}.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default async function Home() {
  const [overview, featured, recent, sample] = await Promise.all([
    getOverview(), getFeatured(), searchHabits(parseState(new URLSearchParams()), 6), getRandom(9),
  ]);

  return (
    <>
      <section className="wrap pt-8 md:pt-12">
        <h1 className="max-w-[26ch] text-display">
          You are probably{" "}
          <span className="relative inline-block">not the only
            <svg aria-hidden viewBox="0 0 300 16" preserveAspectRatio="none" className="drawn absolute -bottom-[0.06em] left-0 h-[0.14em] w-full overflow-visible" fill="none" stroke="var(--color-red)" strokeWidth="3" strokeLinecap="round">
              <path vectorEffect="non-scaling-stroke" d="M2 9C60 3 122 12 181 6s86-3 117 1" />
            </svg>
          </span>{" "}
          person who does that.
        </h1>
        <div className="mt-8 flex flex-wrap items-end justify-between gap-x-10 gap-y-7">
          <p className="max-w-[46ch] text-lead">An ongoing index of peculiar habits, private rituals and oddly specific behaviours shared by ordinary people.</p>
          <div className="flex flex-wrap items-center gap-x-7 gap-y-4">
            <Link href="/index" className="button">Explore the index</Link>
            <Link href="/submit" className="link py-2">Document a habit</Link>
          </div>
        </div>
      </section>

      {featured && <Featured habit={featured} />}

      {sample.length > 0 && <RandomDiscovery sample={sample} />}

      <section aria-labelledby="recent" className="wrap mt-20 lg:mt-28">
        <div className="mb-7 flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2">
          <h2 id="recent" className="text-title">Recently documented</h2>
          <Link href="/index" className="link text-small">See all {plural(overview.total, "entry", "entries")}</Link>
        </div>
        <ArchiveList habits={recent.items} />
      </section>

      <section aria-labelledby="classes" className="wrap mt-24 lg:mt-32">
        <div className="mb-7 flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2">
          <h2 id="classes" className="text-title">Classifications</h2>
          <Link href="/classifications" className="link text-small">What each one covers</Link>
        </div>
        <ClassificationCabinet categories={overview.categories} />
      </section>

      <section aria-labelledby="contribute" className="wrap mt-24 lg:mt-36">
        <div className="index-card px-6 pb-16 pt-6 [--hole:var(--color-paper)] sm:px-10 lg:px-14 lg:pt-10">
          <p aria-hidden className="flex items-baseline justify-between gap-4 font-mono text-[1.02rem]"><span>UH-<span className="ml-1 inline-block w-16 border-b border-ink" /></span><span className="meta">Not yet documented</span></p>
          <h2 id="contribute" className="mt-6 border-b border-red pb-6 text-head">Surely you do something peculiar.</h2>
          <div className="mt-8 grid items-end gap-x-10 gap-y-8 lg:grid-cols-2">
            <p className="max-w-[42ch] text-lead">Document a small behaviour, a private ritual or something you thought was only yours.</p>
            <div className="lg:justify-self-end">
              <Link href="/submit" className="button">Add to the index <span aria-hidden className="arrow arrow-up">↗</span></Link>
              <p className="mt-5 text-small">Not sure which ones are yours? <Link href="/familiarity" className="link">Take the Familiarity Test</Link>.</p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
