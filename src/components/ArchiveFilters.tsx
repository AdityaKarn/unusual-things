"use client";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import type { Category, Overview } from "@/lib/archive/types";
import { type ArchiveState, SORTS, type Sort } from "@/lib/filters";
import { ClassMark } from "./ClassMark";
import { useCloseWhenWide } from "./useWide";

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
    <fieldset className="grid gap-x-6 border-b border-stock py-3 md:grid-cols-[4rem_1fr]">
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
        <fieldset>
          <legend className="sr-only">Classification</legend>
          <div className="cabinet md:grid-cols-5 max-md:!border-t-0">
            {categories.map((c) => (
              <button key={c.id} type="button" aria-pressed={state.categories.includes(c.slug)} onClick={() => change({ categories: flip(state.categories, c.slug) })}
                className="group/c flex min-h-12 items-center gap-3 px-3 py-2 text-left text-small leading-tight transition-colors duration-200 hover:bg-stock-soft hover:text-red aria-pressed:bg-ink aria-pressed:text-paper md:min-h-[3.75rem]">
                <ClassMark code={c.code} />
                <span className="flex-1">{c.name}</span>
                <span className="self-center font-mono text-[0.72rem] opacity-75">{c.count}</span>
              </button>
            ))}
          </div>
        </fieldset>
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
      <select id={id} value={state.sort} onChange={(e) => change({ sort: e.target.value as Sort })} className="field !min-h-11 !border-sage !py-2 !text-small md:!w-auto">
        {options.map((s) => <option key={s} value={s}>{SORTS[s]}</option>)}
      </select>
    </div>
  );
}

/** What is currently narrowing the list. Each slip can be taken off on its own. */
export function ActiveSlips({ state, change, categories }: { state: ArchiveState; change: Change; categories: Category[] | null }) {
  const slips: { key: string; label: string; code?: string; off: () => void }[] = [
    ...(categories ?? []).filter((c) => state.categories.includes(c.slug)).map((c) => ({ key: c.slug, label: c.name, code: c.code, off: () => change({ categories: flip(state.categories, c.slug) }) })),
    ...state.tags.map((t) => ({ key: `tag-${t}`, label: t, off: () => change({ tags: flip(state.tags, t) }) })),
    ...(state.recent ? [{ key: "recent", label: "Last 30 days", off: () => change({ recent: false }) }] : []),
    ...(state.origin ? [{ key: "origin", label: state.origin === "curated" ? "Curated" : "Contributed", off: () => change({ origin: "" as const }) }] : []),
  ];
  if (!slips.length) return null;
  return (
    <ul aria-label="Active filters" className="flex flex-wrap gap-2">
      {slips.map((s) => (
        <li key={s.key}>
          <button type="button" onClick={s.off} aria-label={`Remove filter: ${s.label}`} className="flex min-h-9 items-center gap-2 border border-sage bg-stock-soft px-3 text-small transition-colors duration-200 hover:border-red hover:text-red max-md:min-h-11">
            {s.code && <ClassMark code={s.code} className="size-4" />}{s.label}<span aria-hidden className="text-[1.1em] leading-none">×</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

/** Small screens: the same filters in a panel that rises from the bottom. */
export function FilterDrawer({ active, total, onClear, ...props }: Props & { active: number; total: number | null; onClear: () => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDialogElement>(null);
  useCloseWhenWide(useCallback(() => setOpen(false), []));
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
