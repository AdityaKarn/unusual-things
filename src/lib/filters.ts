export const PAGE_SIZE = 24;
export const MAX_SHOWN = 240;

export const SORTS = {
  recent: "Recently added",
  oldest: "Oldest documented",
  acknowledged: "Most acknowledged",
  random: "Random order",
  relevance: "Closest match",
} as const;
export type Sort = keyof typeof SORTS;
export type View = "list" | "cards";

export type ArchiveState = {
  q: string; categories: string[]; tags: string[]; origin: "" | "curated" | "contributed";
  recent: boolean; sort: Sort; seed: string; view: View; shown: number;
};

type Params = { get(name: string): string | null };
const list = (v: string | null) => [...new Set((v ?? "").split(",").map((s) => s.trim()).filter(Boolean))].slice(0, 20);

export function parseState(p: Params): ArchiveState {
  const q = (p.get("q") ?? "").slice(0, 120);
  const sort = p.get("sort") as Sort;
  const origin = p.get("origin");
  const shown = Number.parseInt(p.get("shown") ?? "", 10);
  return {
    q,
    categories: list(p.get("class")),
    tags: list(p.get("tags")),
    origin: origin === "curated" || origin === "contributed" ? origin : "",
    recent: p.get("recent") === "1",
    // A search is ordered by relevance unless the visitor chooses otherwise.
    sort: Object.hasOwn(SORTS, sort ?? "") && (sort !== "relevance" || q.trim()) ? sort : q.trim() ? "relevance" : "recent",
    seed: (p.get("seed") ?? "").slice(0, 12),
    view: p.get("view") === "cards" ? "cards" : "list",
    shown: Number.isFinite(shown) ? Math.min(Math.max(Math.ceil(shown / PAGE_SIZE) * PAGE_SIZE, PAGE_SIZE), MAX_SHOWN) : PAGE_SIZE,
  };
}

export function toParams(s: ArchiveState): URLSearchParams {
  const p = new URLSearchParams();
  if (s.q) p.set("q", s.q);
  if (s.categories.length) p.set("class", s.categories.join(","));
  if (s.tags.length) p.set("tags", s.tags.join(","));
  if (s.origin) p.set("origin", s.origin);
  if (s.recent) p.set("recent", "1");
  if (s.sort !== (s.q.trim() ? "relevance" : "recent")) p.set("sort", s.sort);
  if (s.sort === "random" && s.seed) p.set("seed", s.seed);
  if (s.view === "cards") p.set("view", "cards");
  if (s.shown > PAGE_SIZE) p.set("shown", String(s.shown));
  return p;
}

/** Everything that changes which records come back, and nothing that does not. */
export const resultKey = (s: ArchiveState) => toParams({ ...s, view: "list", shown: PAGE_SIZE }).toString();

export const fromRecord = (r: Record<string, string | string[] | undefined>): Params => ({
  get: (n) => { const v = r[n]; return (Array.isArray(v) ? v[0] : v) ?? null; },
});
