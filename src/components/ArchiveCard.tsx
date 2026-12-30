import Link from "next/link";
import type { Habit } from "@/lib/archive/types";
import { ArchiveNumber } from "./ArchiveNumber";
import { ClassMark } from "./ClassMark";

/** Tabs sit in a fixed position for each classification, as they would in a drawer. */
export function tabOffset(code: string) {
  const known = ["DR", "SP", "PP", "OA", "UP", "SR", "TB", "DP", "XP", "CR"].indexOf(code);
  const n = known >= 0 ? known : (code.charCodeAt(0) + (code.charCodeAt(1) || 0)) % 10;
  return `calc((100% - 5rem) * ${n / 9})`;
}

/** An index card: tab, red head rule, ruled lines and a hole for the rod. */
export function ArchiveCard({ habit, showCount = false }: { habit: Habit; showCount?: boolean }) {
  return (
    <article className="group relative flex h-full flex-col pt-8 transition-transform duration-200 ease-out hover:-translate-y-1.5 focus-within:-translate-y-1.5">
      <span aria-hidden className="absolute top-0 z-10 flex h-[calc(2rem+1px)] w-20 items-center justify-center gap-2 border border-b-0 border-sage/60 bg-paper font-mono text-meta transition-colors duration-200 group-hover:text-red" style={{ left: tabOffset(habit.category_code) }}>
        <ClassMark code={habit.category_code} className="size-4" />{habit.category_code}
      </span>
      <div className="index-card flex flex-1 flex-col px-5 pb-12 pt-4">
        <p className="flex items-baseline justify-between gap-3">
          <ArchiveNumber value={habit.archive_number} size="body" />
          <span className={`meta ${habit.is_curated ? "" : "border border-red px-1.5 !text-red"}`}>{habit.is_curated ? "Curated" : "Contributed"}</span>
        </p>
        <h3 className="mt-2 flex min-h-[4.6rem] items-end border-b border-red pb-2.5 text-[1.55rem] leading-[1.12]">
          <Link href={`/index/${habit.slug}`} className="row-link transition-colors duration-200 group-hover:text-red">{habit.title}</Link>
        </h3>
        <div className="ruled flex-1 font-mono text-[0.8rem]"><p className="line-clamp-6">{habit.description}</p></div>
        <p className="mt-4 text-small text-ink-soft">
          {habit.category_name}
          {showCount && habit.acknowledgement_count > 0 && <span className="meta block">{habit.acknowledgement_count} {habit.acknowledgement_count === 1 ? "does" : "do"} this too</span>}
        </p>
      </div>
    </article>
  );
}
