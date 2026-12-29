import type { Metadata } from "next";
import Link from "next/link";
import { CategoryEditor, HabitEditor, NoteEditor, ReportItem, Statistics, STATUSES, TagEditor } from "@/components/admin/AdminDashboard";
import { LoginForm } from "@/components/admin/AdminForm";
import { adminRpc, isAdmin, localPasswordMissing } from "@/lib/admin";
import { getOverview } from "@/lib/archive";
import type { AdminHabit, AdminNote, AdminOverview, AdminReport, Status } from "@/lib/archive/types";
import { isLocalMode } from "@/lib/config";
import { logout } from "./actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Administration", robots: { index: false, follow: false } };

const TABS = { habits: "Habits", notes: "Field notes", reports: "Reports", categories: "Classifications", tags: "Tags", statistics: "Statistics" } as const;
type Tab = keyof typeof TABS;
const SIZE = 20;
const NAMES: Record<Status, string> = { pending: "Waiting for review", approved: "Published", rejected: "Rejected" };

export default async function Admin({ searchParams }: PageProps<"/admin">) {
  if (!(await isAdmin())) {
    return (
      <div className="wrap pt-10 md:pt-16"><div className="max-w-md">
        <h1 className="mb-8 text-head">Archive staff only</h1>
        {localPasswordMissing()
          ? <p>Set <code className="font-mono">LOCAL_ADMIN_PASSWORD</code> in <code className="font-mono">.env.local</code> and restart the server to sign in during local development.</p>
          : <LoginForm local={isLocalMode} />}
      </div></div>
    );
  }

  const raw = await searchParams;
  const one = (k: string) => { const v = raw[k]; return (Array.isArray(v) ? v[0] : v) ?? ""; };
  const tab: Tab = Object.hasOwn(TABS, one("tab")) ? (one("tab") as Tab) : "habits";
  const status: Status = STATUSES.includes(one("status") as Status) ? (one("status") as Status) : "pending";
  const q = one("q").slice(0, 100);
  const page = Math.max(1, Number.parseInt(one("page"), 10) || 1);
  const href = (p: Record<string, string | number>) => `/admin?${new URLSearchParams(Object.entries({ tab, status, ...(q && { q }), ...p }).map(([k, v]) => [k, String(v)]))}`;

  const [stats, overview] = await Promise.all([adminRpc<AdminOverview>("admin_overview"), getOverview()]);
  const counts: Partial<Record<Tab, number>> = { habits: stats.habits.pending, notes: stats.notes.pending, reports: stats.reports.open };
  const slice = { p_limit: SIZE, p_offset: (page - 1) * SIZE };

  let total = 0;
  let body: React.ReactNode;
  if (tab === "habits") {
    const r = await adminRpc<{ total: number; items: AdminHabit[] }>("admin_list_habits", { p_status: status, p_q: q, ...slice });
    total = r.total;
    body = <ul>{r.items.map((h) => <HabitEditor key={h.id} habit={h} categories={overview.categories} />)}</ul>;
  } else if (tab === "notes") {
    const r = await adminRpc<{ total: number; items: AdminNote[] }>("admin_list_notes", { p_status: status, ...slice });
    total = r.total;
    body = <ul>{r.items.map((n) => <NoteEditor key={n.id} note={n} />)}</ul>;
  } else if (tab === "reports") {
    const open = one("closed") !== "1";
    const items = await adminRpc<AdminReport[]>("admin_list_reports", { p_open: open });
    total = items.length;
    body = (<><p className="mb-6 text-small"><Link className="link" href={open ? "/admin?tab=reports&closed=1" : "/admin?tab=reports"}>{open ? "Show closed reports" : "Show open reports"}</Link></p><ul>{items.map((r) => <ReportItem key={r.id} report={r} />)}</ul></>);
  } else if (tab === "categories") {
    total = 1;
    body = <><p className="mb-6 max-w-[60ch] text-small text-ink-soft">Page addresses stay the same when a name changes. Only empty classifications can be deleted.</p><ul>{overview.categories.map((c) => <CategoryEditor key={c.id} category={c} />)}<CategoryEditor key={`new-${overview.categories.length}`} /></ul></>;
  } else if (tab === "tags") {
    total = overview.tags.length;
    body = <><p className="mb-6 max-w-[60ch] text-small text-ink-soft">Renaming a tag to one that already exists merges the two. Tags are added on each entry.</p><ul>{overview.tags.map((t) => <TagEditor key={t.tag} {...t} />)}</ul></>;
  } else {
    total = 1;
    body = <Statistics o={stats} categories={overview.categories} />;
  }

  return (
    <div className="wrap">
      <div className="flex flex-wrap items-baseline justify-between gap-4 pb-6 pt-8">
        <h1 className="text-title">Administration</h1>
        <form action={logout}><button className="link min-h-11 text-small">Sign out</button></form>
      </div>
      <nav aria-label="Administration" className="flex gap-x-7 overflow-x-auto border-y border-ink py-2 text-small">
        {(Object.keys(TABS) as Tab[]).map((t) => (
          <Link key={t} href={`/admin?tab=${t}`} aria-current={t === tab ? "page" : undefined} className="nav-link min-h-9 whitespace-nowrap aria-[current]:font-medium">{TABS[t]}{counts[t] ? <span className="ml-1.5 font-mono text-red">{counts[t]}</span> : null}</Link>
        ))}
      </nav>
      <div className="pt-8">
        {(tab === "habits" || tab === "notes") && (
          <div className="mb-8 flex flex-wrap items-center gap-x-6 gap-y-3 text-small">
            {STATUSES.map((s) => <Link key={s} href={href({ status: s, page: 1 })} aria-current={s === status ? "true" : undefined} className="nav-link">{NAMES[s]} <span className="font-mono text-ink-soft">{stats[tab][s]}</span></Link>)}
            {tab === "habits" && (
              <form className="flex w-full gap-2 sm:ml-auto sm:w-auto"><input type="hidden" name="tab" value="habits" /><input type="hidden" name="status" value={status} />
                <input name="q" aria-label="Search these entries" placeholder="Search" defaultValue={q} className="field !py-2 !text-small" /><button className="button button-small button-quiet">Search</button></form>
            )}
          </div>
        )}
        {total === 0 && <p className="border-t border-stock py-10 font-serif text-title">Nothing here. All is in order.</p>}
        {body}
        {(tab === "habits" || tab === "notes") && total > SIZE && (
          <nav aria-label="Pages" className="mt-8 flex items-center gap-6 border-t border-ink pt-5 text-small">
            {page > 1 && <Link className="link" href={href({ page: page - 1 })}>Previous</Link>}
            <span className="meta">Page {page} of {Math.ceil(total / SIZE)}</span>
            {page * SIZE < total && <Link className="link" href={href({ page: page + 1 })}>Next</Link>}
          </nav>
        )}
      </div>
    </div>
  );
}
