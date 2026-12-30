"use client";
import { AnimatePresence, m } from "motion/react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Category, HabitPage, Overview } from "@/lib/archive/types";
import { type ArchiveState, MAX_SHOWN, PAGE_SIZE, parseState, resultKey, SORTS, toParams } from "@/lib/filters";
import { plural } from "@/lib/format";
import { ActiveSlips, ArchiveFilters, type Change, FilterDrawer, SortSelect } from "./ArchiveFilters";
import { ArchiveList } from "./ArchiveList";
import { ArchiveSearch } from "./ArchiveSearch";
import { ViewSwitcher } from "./ViewSwitcher";

type Props = { initial: HabitPage; initialKey: string; categories: Category[]; tags: Overview["tags"]; lockedCategory?: string };
type Loaded = HabitPage & { key: string };

/**
 * The address bar is the only place filter state lives, so list and card views share it,
 * and every search can be bookmarked, shared and returned to.
 */
export function ArchiveBrowser({ initial, initialKey, categories, tags, lockedCategory }: Props) {
  const params = useSearchParams();
  const pathname = usePathname();
  const state = useMemo(() => {
    const s = parseState(params);
    return lockedCategory ? { ...s, categories: [lockedCategory] } : s;
  }, [params, lockedCategory]);
  const key = resultKey(state);

  const [data, setData] = useState<Loaded>({ ...initial, key: initialKey });
  const [failed, setFailed] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [draft, setDraft] = useState(state.q);
  const [lastQ, setLastQ] = useState(state.q);
  const typing = useRef<ReturnType<typeof setTimeout>>(undefined);

  // Follow changes that did not come from the box: clear-all, Back, a tag link.
  if (state.q !== lastQ) {
    setLastQ(state.q);
    if (state.q !== draft.trim()) setDraft(state.q);
  }

  const write = useCallback((next: ArchiveState) => {
    const p = toParams({ ...next, categories: lockedCategory ? [] : next.categories }).toString();
    const base = pathname.replace(/^\/archive/, "/index");
    window.history.replaceState(null, "", p ? `${base}?${p}` : base);
  }, [pathname, lockedCategory]);

  const change: Change = useCallback((patch) => {
    // Read the live address rather than the last render, so quick changes never overwrite each other.
    const current = parseState(new URLSearchParams(window.location.search));
    const next = { ...current, ...patch };
    if (!("view" in patch) && !("shown" in patch)) next.shown = PAGE_SIZE;
    if ("q" in patch) {
      if (current.sort === "recent" && patch.q?.trim()) next.sort = "relevance";
      if (current.sort === "relevance" && !patch.q?.trim()) next.sort = "recent";
    }
    if (patch.sort === "random") next.seed = Math.random().toString(36).slice(2, 10);
    write(next);
  }, [write]);

  function search(value: string) {
    setDraft(value);
    clearTimeout(typing.current);
    typing.current = setTimeout(() => change({ q: value.trim() }), value ? 220 : 0);
  }
  useEffect(() => () => clearTimeout(typing.current), []);

  const want = state.shown;
  const same = data.key === key;
  const complete = same && (data.items.length >= Math.min(want, data.total));
  const request = `${key}|${want}|${attempt}`;
  const error = failed === request;

  useEffect(() => {
    if (complete) return;
    const abort = new AbortController();
    const have = same ? data.items : [];
    const p = new URLSearchParams(toParams(state));
    p.set("offset", String(have.length));
    p.set("limit", String(want - have.length));
    fetch(`/api/habits?${p}`, { signal: abort.signal })
      .then((r) => (r.ok ? (r.json() as Promise<HabitPage>) : Promise.reject(new Error(String(r.status)))))
      .then((page) => {
        const known = new Set(have.map((h) => h.id));
        const items = [...have, ...page.items.filter((h) => !known.has(h.id))];
        // If the archive changed underneath us and nothing new arrived, trust what we have.
        setData({ key, items, total: page.items.length ? page.total : items.length });
      })
      .catch((e) => { if (e.name !== "AbortError") setFailed(request); });
    return () => abort.abort();
    // `request` covers key, want and attempt.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [request, complete]);

  const loading = !complete && !error;
  const active = (lockedCategory ? 0 : state.categories.length) + state.tags.length + (state.origin ? 1 : 0) + (state.recent ? 1 : 0);
  const clear = () => { clearTimeout(typing.current); setDraft(""); change({ q: "", categories: [], tags: [], origin: "", recent: false }); };
  const filters = { state, change, categories: lockedCategory ? null : categories, tags };
  const left = data.total - data.items.length;

  return (
    <div>
      <ArchiveSearch value={draft} onChange={search} placeholder={lockedCategory ? "Search this classification" : "Spoons, doors, strangers"} />
      <p className="mt-2.5 text-small text-ink-soft">Looks through titles, descriptions, tags and field notes. An archive number works too.</p>
      <div className="mt-8 max-md:hidden"><ArchiveFilters {...filters} /></div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-4 md:mt-10">
        <div className="flex items-center gap-3 max-md:w-full md:order-2 md:gap-6">
          <FilterDrawer {...filters} active={active} total={same ? data.total : null} onClear={clear} />
          <SortSelect state={state} change={change} />
          <ViewSwitcher view={state.view} onChange={(view) => change({ view })} />
        </div>
        <p role="status" className="font-serif text-entry">
          {error ? "The archive did not answer" : !same ? "Looking through the drawers" : `${plural(data.total, "entry", "entries")}, ${SORTS[state.sort].toLowerCase()}`}
        </p>
      </div>
      <div className="mb-5 mt-3 flex min-h-3 flex-wrap items-center gap-x-5 gap-y-2">
        <ActiveSlips state={state} change={change} categories={filters.categories} />
        {(active > 0 || state.q) && <button type="button" onClick={clear} className="link min-h-9 text-small max-md:min-h-11">Clear all</button>}
      </div>

      {error ? (
        <div className="border-y border-stock py-16">
          <p className="text-title font-serif">The drawer is stuck.</p>
          <p className="mt-3">The archive could not be reached just now.</p>
          <button type="button" className="button mt-6" onClick={() => setAttempt((n) => n + 1)}>Try again</button>
        </div>
      ) : same && data.total === 0 ? (
        <div className="border-y border-stock py-16">
          <p className="text-title font-serif">Nothing unusual found here. Yet.</p>
          <p className="mt-3 max-w-[48ch] text-ink-soft">Try a plainer word, or fewer filters. If the habit is yours, it may simply not have been written down.</p>
          <div className="mt-6 flex flex-wrap items-center gap-6">
            {(active > 0 || state.q) && <button type="button" className="button" onClick={clear}>Clear all</button>}
            <Link href="/submit" className="link py-2">Document it yourself</Link>
          </div>
        </div>
      ) : (
        <>
          <div aria-busy={loading} className={`transition-opacity duration-200 ${same ? "" : "opacity-45"}`}>
            <AnimatePresence mode="wait" initial={false}>
              <m.div key={`${data.key}|${state.view}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.13 }}>
                <ArchiveList habits={data.items} view={state.view} showCount={state.sort === "acknowledged"} guides={data.key === "" || data.key === "sort=oldest"} />
              </m.div>
            </AnimatePresence>
          </div>
          {same && left > 0 && want < MAX_SHOWN && (
            <div className="mt-10 flex flex-wrap items-center gap-6">
              <button type="button" className="button button-quiet" disabled={loading} onClick={() => change({ shown: want + PAGE_SIZE })}>
                {loading ? "Fetching more" : `Show ${Math.min(PAGE_SIZE, left)} more`}
              </button>
              <p className="meta">{data.items.length} of {data.total}</p>
            </div>
          )}
          {same && left > 0 && want >= MAX_SHOWN && <p className="mt-10 max-w-[50ch]">That is a great many habits for one page. Search or filter to reach the remaining {left}.</p>}
        </>
      )}
    </div>
  );
}
