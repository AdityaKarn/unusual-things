"use client";
import { useEffect, useId, useRef, useState } from "react";
import type { Category, Overview } from "@/lib/archive/types";
import { type ArchiveState, SORTS, type Sort } from "@/lib/filters";

export type Change = (patch: Partial<ArchiveState>) => void;
type Props = { state: ArchiveState; change: Change; categories: Category[] | null; tags: Overview["tags"] };

const flip = (all: string[], v: string) => (all.includes(v) ? all.filter((x) => x !== v) : [...all, v]);
const TAGS_SHOWN = 12;

function Toggle({ on, onClick, children, count }: { on: boolean; onClick: () => void; children: React.ReactNode; count?: number }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick}
      className="group/t inline-flex min-h-10 items-center gap-1.5 text-left text-small transition-colors duration-200 hover:text-red aria-pressed:text-red md:min-h-7">
      <span className="border-b border-transparent group-aria-pressed/t:border-red">{children}</span>
      {count !== undefined && <span className="font-mono text-[0.72rem] text-ink-soft group-aria-pressed/t:text-red">{count}</span>}
    </button>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <fieldset className="grid gap-x-6 border-t border-stock py-3 md:grid-cols-[7rem_1fr] md:py-2">
      <legend className="sr-only">{label}</legend>
      <span aria-hidden className="py-1 text-small font-medium">{label}</span>
      <div className="flex flex-wrap gap-x-5 gap-y-0.5">{children}</div>
    </fieldset>
  );
}

export function ArchiveFilters({ state, change, categories, tags }: Props) {
  const [all, setAll] = useState(false);
  const visible = tags.filter((t, i) => all || i < TAGS_SHOWN || state.tags.includes(t.tag));
  const origin = (v: "curated" | "contributed") => change({ origin: state.origin === v ? "" : v });
  return (
    <div>
      {categories && (
        <Row label="Classification">
          {categories.map((c) => <Toggle key={c.id} on={state.categories.includes(c.slug)} count={c.count} onClick={() => change({ categories: flip(state.categories, c.slug) })}>{c.name}</Toggle>)}
        </Row>
      )}
      {tags.length > 0 && (
        <Row label="Tags">
          {visible.map((t) => <Toggle key={t.tag} on={state.tags.includes(t.tag)} count={t.count} onClick={() => change({ tags: flip(state.tags, t.tag) })}>{t.tag}</Toggle>)}
          {tags.length > TAGS_SHOWN && <button type="button" onClick={() => setAll(!all)} aria-expanded={all} className="link min-h-10 text-small md:min-h-7">{all ? "Fewer tags" : `All ${tags.length} tags`}</button>}
        </Row>
      )}
      <Row label="Show">
        <Toggle on={state.recent} onClick={() => change({ recent: !state.recent })}>Added in the last 30 days</Toggle>
        <Toggle on={state.origin === "contributed"} onClick={() => origin("contributed")}>Contributed by visitors</Toggle>
        <Toggle on={state.origin === "curated"} onClick={() => origin("curated")}>Curated by the studio</Toggle>
      </Row>
    </div>
  );
}

export function SortSelect({ state, change }: { state: ArchiveState; change: Change }) {
  const id = useId();
  const options = (Object.keys(SORTS) as Sort[]).filter((s) => s !== "relevance" || state.q.trim());
  return (
    <div className="flex min-w-0 flex-1 items-center gap-2.5 text-small md:flex-none">
      <label htmlFor={id} className="max-md:sr-only">Order</label>
      <select id={id} value={state.sort} onChange={(e) => change({ sort: e.target.value as Sort })} className="field !min-h-11 !py-2 !text-small md:!w-auto">
        {options.map((s) => <option key={s} value={s}>{SORTS[s]}</option>)}
      </select>
    </div>
  );
}

/** Small screens: the same filters in a panel that rises from the bottom. */
export function FilterDrawer({ active, total, onClear, ...props }: Props & { active: number; total: number | null; onClear: () => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (open && !ref.current?.open) ref.current?.showModal();
    if (!open) ref.current?.close();
  }, [open]);
  return (
    <>
      <button type="button" aria-haspopup="dialog" onClick={() => setOpen(true)} className="min-h-11 border border-sage px-4 text-small md:hidden">Filter{active > 0 && ` (${active})`}</button>
      <dialog ref={ref} aria-label="Filter the index" onClose={() => setOpen(false)} onClick={(e) => e.target === e.currentTarget && setOpen(false)}
        className="mx-0 mb-0 mt-auto max-h-[85dvh] w-full max-w-none bg-paper md:hidden">
        {open && (
          <div className="flex max-h-[85dvh] flex-col">
            <div className="flex items-center justify-between border-b border-ink px-5 py-2">
              <h2 className="text-entry">Filter</h2>
              <button type="button" onClick={onClear} disabled={!active} className="link min-h-11 text-small disabled:opacity-50">Clear all</button>
            </div>
            <div className="overflow-y-auto overscroll-contain px-5 pb-4"><ArchiveFilters {...props} /></div>
            <div className="border-t border-stock p-4">
              <button type="button" onClick={() => setOpen(false)} className="button w-full">{total === null ? "Show entries" : total === 1 ? "Show 1 entry" : `Show ${total} entries`}</button>
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}
