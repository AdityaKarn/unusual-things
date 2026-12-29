import Link from "next/link";
import type { Habit } from "@/lib/archive/types";

/** Tabs sit in a fixed position for each classification, as they would in a drawer. */
function tabOffset(code: string) {
  const known = ["DR", "SP", "PP", "OA", "UP", "SR", "TB", "DP", "XP", "CR"].indexOf(code);
  const n = known >= 0 ? known : (code.charCodeAt(0) + code.charCodeAt(1)) % 10;
  return `calc((100% - 3.5rem) * ${n / 9})`;
}

export function ArchiveCard({ habit }: { habit: Habit }) {
  return (
    <article className="group relative flex h-full flex-col pt-7">
      <span className="absolute top-0 flex h-7 w-14 items-center justify-center border border-b-0 border-stock bg-stock-soft font-mono text-meta transition-colors duration-200 group-hover:border-red group-hover:text-red" style={{ left: tabOffset(habit.category_code) }} aria-hidden>
        {habit.category_code}
      </span>
      <div className="flex flex-1 flex-col border border-stock p-5 transition-colors duration-200 group-hover:border-red group-hover:bg-stock-soft">
        <p className="meta flex justify-between gap-3">
          <span className="text-ink">{habit.archive_number}</span>
          <span className={habit.is_curated ? "" : "text-red"}>{habit.is_curated ? "curated" : "contributed"}</span>
        </p>
        <h3 className="mt-9 text-[1.7rem] leading-[1.12]">
          <Link href={`/index/${habit.slug}`} className="row-link">{habit.title}</Link>
        </h3>
        <p className="mt-3 line-clamp-4 text-small text-ink-soft">{habit.description}</p>
        <p className="meta mt-auto flex items-end justify-between gap-3 pt-7">
          <span>{habit.category_name}</span>
          <span aria-hidden className="arrow group-hover:text-red">→</span>
        </p>
      </div>
    </article>
  );
}
