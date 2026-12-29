import type { Habit } from "@/lib/archive/types";
import type { View } from "@/lib/filters";
import { ArchiveCard } from "./ArchiveCard";
import { ArchiveEntry } from "./ArchiveEntry";

export function ArchiveList({ habits, view = "list", showCount }: { habits: Habit[]; view?: View; showCount?: boolean }) {
  if (view === "cards") {
    return (
      <ul className="grid gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {habits.map((h) => <li key={h.id}><ArchiveCard habit={h} /></li>)}
      </ul>
    );
  }
  return (
    <ul className="border-b border-stock">
      {habits.map((h) => <li key={h.id}><ArchiveEntry habit={h} showCount={showCount} /></li>)}
    </ul>
  );
}
