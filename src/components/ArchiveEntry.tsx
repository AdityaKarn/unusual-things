import Link from "next/link";
import type { Habit } from "@/lib/archive/types";
import { ArchiveNumber } from "./ArchiveNumber";
import { ClassificationLabel } from "./ClassificationLabel";

export const ENTRY_COLUMNS = "md:grid-cols-[6.5rem_minmax(0,5fr)_minmax(0,6fr)] md:gap-x-8 lg:grid-cols-[7.5rem_minmax(0,5fr)_minmax(0,6fr)_11.5rem]";

/** One line of the catalogue. */
export function ArchiveEntry({ habit, showCount = false }: { habit: Habit; showCount?: boolean }) {
  return (
    <article className={`group relative grid gap-y-3 border-t border-stock py-6 md:py-7 ${ENTRY_COLUMNS}`}>
      <span aria-hidden className="absolute -top-px left-0 h-0.5 w-full origin-left scale-x-0 bg-red transition-transform duration-200 ease-out group-hover:scale-x-100" />
      <p className="flex items-baseline gap-4 md:block md:pt-1">
        <ArchiveNumber value={habit.archive_number} size="body" className="transition-colors duration-200 group-hover:text-red" />
        <span className={`meta md:mt-1 md:block ${habit.is_curated ? "" : "!text-red"}`}>{habit.is_curated ? "Curated" : "Contributed"}</span>
      </p>
      <div>
        <h3 className="text-[clamp(1.5rem,1.35rem+0.6vw,1.85rem)] leading-[1.14]">
          <Link href={`/index/${habit.slug}`} className="row-link transition-colors duration-200 group-hover:text-red">{habit.title}</Link>
        </h3>
        {habit.tags.length > 0 && <p className="mt-2 font-serif text-body italic text-ink-soft max-md:hidden"><span className="sr-only">Tags: </span>{habit.tags.join(", ")}</p>}
      </div>
      <p className="line-clamp-4 max-w-[60ch] self-start font-serif text-[1.08rem] leading-[1.5] md:pt-0.5">{habit.description}</p>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-ink-soft md:col-start-2 md:col-end-4 lg:col-start-4 lg:block lg:pt-1">
        <ClassificationLabel code={habit.category_code} name={habit.category_name} />
        {showCount && habit.acknowledgement_count > 0 && (
          <p className="meta lg:mt-1.5">{habit.acknowledgement_count} {habit.acknowledgement_count === 1 ? "does" : "do"} this too</p>
        )}
      </div>
    </article>
  );
}
