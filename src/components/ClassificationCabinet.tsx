import Link from "next/link";
import type { Category } from "@/lib/archive/types";
import { ClassMark } from "./ClassMark";

/** The classifications as the front of a filing cabinet. */
export function ClassificationCabinet({ categories }: { categories: Category[] }) {
  return (
    <ul className="cabinet grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
      {categories.map((c) => (
        <li key={c.id}>
          <Link href={`/classifications/${c.slug}`} className="group flex h-full min-h-40 flex-col p-4 transition-colors duration-200 hover:bg-stock-soft hover:text-red sm:min-h-48 sm:p-5">
            <span className="flex items-start justify-between">
              <ClassMark code={c.code} className="size-9 transition-transform duration-200 group-hover:-translate-y-1" />
              <span aria-hidden className="font-mono text-meta text-ink-soft group-hover:text-red">{c.code}</span>
            </span>
            <span className="mt-auto pt-6 font-serif text-entry [hyphens:manual]">{c.name}</span>
            <span className="meta mt-1.5 group-hover:text-red">{c.count} {c.count === 1 ? "entry" : "entries"}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
