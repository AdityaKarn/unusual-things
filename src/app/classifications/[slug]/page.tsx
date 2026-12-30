import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArchiveBrowser } from "@/components/ArchiveBrowser";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { ClassStamp } from "@/components/ClassStamp";
import { PageHeading } from "@/components/PageHeading";
import { getOverview, searchHabits } from "@/lib/archive";
import { fromRecord, parseState, resultKey } from "@/lib/filters";
import { plural } from "@/lib/format";

type Props = PageProps<"/classifications/[slug]">;
const find = async (slug: string) => (await getOverview()).categories.find((c) => c.slug === slug);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = await find((await params).slug);
  return c ? { title: c.name, description: c.description, alternates: { canonical: `/classifications/${c.slug}` } } : {};
}

export default async function Classification({ params, searchParams }: Props) {
  const { slug } = await params;
  const category = await find(slug);
  if (!category) notFound();
  const state = { ...parseState(fromRecord(await searchParams)), categories: [slug] };
  const [overview, initial] = await Promise.all([getOverview(), searchHabits(state, state.shown)]);
  // Offer only tags that lead somewhere within this classification.
  const everything = await searchHabits({ ...parseState(new URLSearchParams()), categories: [slug] }, 240);
  const counts = new Map<string, number>();
  for (const h of everything.items) for (const t of h.tags) counts.set(t, (counts.get(t) ?? 0) + 1);
  const tags = overview.tags.filter((t) => counts.has(t.tag)).map((t) => ({ tag: t.tag, count: counts.get(t.tag)! }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));

  return (
    <div className="wrap">
      <Breadcrumbs trail={[["Classifications", "/classifications"], [category.name]]} />
      <PageHeading title={category.name} stamp={<ClassStamp code={category.code} name={category.name} />} aside={`${category.code}, ${plural(category.count, "entry", "entries")}`}>{category.description}</PageHeading>
      <ArchiveBrowser key={slug} initial={initial} initialKey={resultKey(state)} categories={overview.categories} tags={tags} lockedCategory={slug} />
    </div>
  );
}
