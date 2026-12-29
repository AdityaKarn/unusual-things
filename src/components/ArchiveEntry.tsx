import Link from "next/link";
import type { Habit } from "@/lib/archive/types";
import { ClassificationLabel } from "./ClassificationLabel";

/** One line of the catalogue. */
export function ArchiveEntry({ habit, showCount = false }: { habit: Habit; showCount?: boolean }) {
  return (
    <article className="group relative grid grid-cols-[1fr_auto] gap-x-4 gap-y-1.5 border-t border-stock py-5 transition-colors duration-200 hover:bg-stock-soft md:grid-cols-[6.5rem_minmax(0,5fr)_minmax(0,6fr)_1.25rem] md:gap-x-6 lg:grid-cols-[7rem_minmax(0,5fr)_minmax(0,6fr)_12.5rem_1.25rem] lg:py-4">
      <p className="meta col-start-1 row-start-1 flex gap-3 md:block md:pt-1.5">
        <span className="text-ink">{habit.archive_number}</span>
        {!habit.is_curated && <span className="text-red md:block">contributed</span>}
      </p>
      <h3 className="col-span-2 text-entry md:col-span-1 md:col-start-2 md:row-start-1">
        <Link href={`/index/${habit.slug}`} className="row-link inline-block transition-transform duration-200 md:group-hover:translate-x-1.5">{habit.title}</Link>
      </h3>
      <p className="col-span-2 line-clamp-2 self-start text-small text-ink-soft md:col-span-1 md:col-start-3 md:row-start-1 md:pt-1">{habit.description}</p>
      <p className="col-span-2 mt-1 md:col-span-2 md:col-start-2 lg:col-span-1 lg:col-start-4 lg:row-start-1 lg:mt-0 lg:pt-1">
        <ClassificationLabel code={habit.category_code} name={habit.category_name} />
        {showCount && habit.acknowledgement_count > 0 && (
          <span className="meta ml-4 lg:ml-0 lg:block">{habit.acknowledgement_count} {habit.acknowledgement_count === 1 ? "does" : "do"} this too</span>
        )}
      </p>
      <span aria-hidden className="arrow col-start-2 row-start-1 self-start justify-self-end text-ink-soft group-hover:text-red md:col-start-4 md:pt-1 lg:col-start-5">→</span>
    </article>
  );
}
