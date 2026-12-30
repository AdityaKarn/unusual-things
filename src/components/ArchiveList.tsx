import type { Habit } from "@/lib/archive/types";
import type { View } from "@/lib/filters";
import { ArchiveCard } from "./ArchiveCard";
import { ArchiveEntry, ENTRY_COLUMNS } from "./ArchiveEntry";

const decade = (h: Habit) => Math.floor((Number(h.archive_number.slice(3)) - 1) / 10);
const label = (n: number) => String(n).padStart(4, "0");

type Props = { habits: Habit[]; view?: View; showCount?: boolean; /** Mark every ten numbers. Only sensible when in numerical order. */ guides?: boolean };

export function ArchiveList({ habits, view = "list", showCount, guides = false }: Props) {
  if (view === "cards") {
    return (
      <div className="bleed border-y border-stock bg-stock-soft py-10">
        <ul className="grid gap-x-6 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">
          {habits.map((h) => <li key={h.id}><ArchiveCard habit={h} showCount={showCount} /></li>)}
        </ul>
      </div>
    );
  }
  return (
    <div>
      <div aria-hidden className={`meta hidden border-t border-ink py-2.5 md:grid ${ENTRY_COLUMNS}`}>
        <span>Number</span><span>Habit</span><span>Observation</span><span className="max-lg:hidden">Filed under</span>
      </div>
      <ul className="border-b border-ink">
        {habits.map((h, i) => (
          <li key={h.id}>
            {guides && i > 0 && decade(h) !== decade(habits[i - 1]) && (
              <p aria-hidden className="flex justify-end border-t border-ink"><span className="border-x border-b border-ink px-3 py-1 font-mono text-meta">{label(decade(h) * 10 + 1)} to {label(decade(h) * 10 + 10)}</span></p>
            )}
            <ArchiveEntry habit={h} showCount={showCount} />
          </li>
        ))}
      </ul>
    </div>
  );
}
