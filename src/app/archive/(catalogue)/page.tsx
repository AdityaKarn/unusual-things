import type { Metadata } from "next";
import { ArchiveBrowser } from "@/components/ArchiveBrowser";
import { PageHeading } from "@/components/PageHeading";
import { getOverview, searchHabits } from "@/lib/archive";
import { fromRecord, parseState, resultKey } from "@/lib/filters";
import { plural } from "@/lib/format";

export const metadata: Metadata = {
  title: "The Index",
  description: "A record of the things people do, often without knowing why. Browse, search and filter every documented habit.",
  alternates: { canonical: "/index" },
};

export default async function IndexPage({ searchParams }: PageProps<"/archive">) {
  const state = parseState(fromRecord(await searchParams));
  const [overview, initial] = await Promise.all([getOverview(), searchHabits(state, state.shown)]);
  return (
    <div className="wrap">
      <PageHeading title="The Index" aside={`${plural(overview.total, "approved entry", "approved entries")} on record`}>
        A record of the things people do, often without knowing why.
      </PageHeading>
      <ArchiveBrowser initial={initial} initialKey={resultKey(state)} categories={overview.categories} tags={overview.tags} />
    </div>
  );
}
