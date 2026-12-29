import Link from "next/link";
import type { AdminHabit, AdminNote, AdminOverview, AdminReport, Category, Status } from "@/lib/archive/types";
import { formatDate } from "@/lib/format";
import { AdminForm, ConfirmButton } from "./AdminForm";

const Go = ({ intent, children, quiet = false }: { intent: string; children: React.ReactNode; quiet?: boolean }) => (
  <button type="submit" name="intent" value={intent} className={`button button-small ${quiet ? "button-quiet" : ""}`}>{children}</button>
);
const Label = ({ text, children }: { text: string; children: React.ReactNode }) => <label className="block text-small"><span className="mb-1 block text-ink-soft">{text}</span>{children}</label>;

export function HabitEditor({ habit: h, categories }: { habit: AdminHabit; categories: Category[] }) {
  return (
    <li className="border-t border-ink py-7">
      <div className="meta mb-4 flex flex-wrap gap-x-5 gap-y-1">
        <span className="text-ink">{h.archive_number ?? "Not numbered yet"}</span>
        <span>{h.is_curated ? "Curated" : `Contributed by ${h.contributor_alias ?? "anonymous"}`}</span>
        <span>Received {formatDate(h.created_at)}</span>
        {h.status === "approved" && <Link href={`/index/${h.slug}`} className="link">View entry</Link>}
        {h.featured_at && <span className="text-red">Featured</span>}
      </div>
      {/* Remounting after a save shows the stored values, including tidied tags. */}
      <AdminForm key={`${h.title}|${h.description}|${h.tags}|${h.category_id}|${h.is_curated}`} className="grid gap-5 lg:grid-cols-12">
        <input type="hidden" name="id" value={h.id} />
        <div className="space-y-4 lg:col-span-7">
          <Label text="Title"><input name="title" defaultValue={h.title} maxLength={90} required className="field font-serif !text-[1.3rem]" /></Label>
          <Label text="Description"><textarea name="description" defaultValue={h.description} maxLength={900} rows={4} required className="field" /></Label>
          {h.additional_context && <div className="border-l-2 border-sage pl-4 text-small"><p className="text-ink-soft">Context for reviewers, never published</p><p className="mt-1 whitespace-pre-line break-words">{h.additional_context}</p></div>}
        </div>
        <div className="space-y-4 lg:col-span-5">
          <Label text="Classification"><select name="category" defaultValue={h.category_id} className="field">{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Label>
          <Label text="Tags, separated by commas"><input name="tags" defaultValue={h.tags.join(", ")} className="field" /></Label>
          <label className="flex items-center gap-3 text-small"><input type="checkbox" name="curated" defaultChecked={h.is_curated} className="checkbox" />Curated entry, not a public contribution</label>
        </div>
        <div className="flex flex-wrap items-center gap-3 lg:col-span-12">
          {h.status === "approved" ? (
            <><Go intent="habit.save">Save changes</Go><Go intent={h.featured_at ? "habit.unfeature" : "habit.feature"} quiet>{h.featured_at ? "Stop featuring" : "Feature on homepage"}</Go><ConfirmButton intent="habit.reject" label="Withdraw" confirm="Withdraw this entry" /></>
          ) : (
            <><Go intent="habit.approve">Approve and publish</Go><Go intent="habit.save" quiet>Save without publishing</Go>
              {h.status === "pending" ? <Go intent="habit.reject" quiet>Reject</Go> : <><Go intent="habit.pending" quiet>Return to queue</Go><ConfirmButton intent="habit.delete" label="Delete" confirm="Delete permanently" /></>}</>
          )}
        </div>
      </AdminForm>
    </li>
  );
}

export function NoteEditor({ note: n }: { note: AdminNote }) {
  return (
    <li className="border-t border-ink py-6">
      <p className="meta mb-3 flex flex-wrap gap-x-5"><span className="text-ink">{n.contributor_alias ?? "Anonymous"}</span><span>{formatDate(n.created_at)}</span>
        <span>On {n.habit_status === "approved" ? <Link className="link" href={`/index/${n.habit_slug}`}>{n.habit_title}</Link> : n.habit_title}</span></p>
      <AdminForm key={n.content}>
        <input type="hidden" name="id" value={n.id} />
        <textarea name="content" aria-label="Note" defaultValue={n.content} maxLength={600} rows={3} required className="field" />
        <div className="mt-3 flex flex-wrap items-center gap-3">
          {n.status === "approved" ? <Go intent="note.save">Save changes</Go> : <Go intent="note.approve">Approve and publish</Go>}
          {n.status !== "rejected" ? <Go intent="note.reject" quiet>{n.status === "approved" ? "Withdraw" : "Reject"}</Go> : <ConfirmButton intent="note.delete" label="Delete" confirm="Delete permanently" />}
        </div>
      </AdminForm>
    </li>
  );
}

export function ReportItem({ report: r }: { report: AdminReport }) {
  const live = r.field_note_id ? r.note_status === "approved" : r.habit_status === "approved";
  return (
    <li className="border-t border-ink py-6">
      <p className="meta">{formatDate(r.created_at)}, about {r.field_note_id ? "a field note on " : ""}{r.habit_status === "approved" ? <Link className="link" href={`/index/${r.habit_slug}`}>{r.habit_title}</Link> : r.habit_title}</p>
      <p className="mt-3 max-w-[65ch] whitespace-pre-line break-words">{r.reason}</p>
      {r.note_content && <blockquote className="mt-3 max-w-[65ch] border-l-2 border-sage pl-4 text-small">{r.note_content}</blockquote>}
      {r.status === "open" ? (
        <AdminForm className="mt-4">
          <input type="hidden" name="id" value={r.id} /><input type="hidden" name="habit" value={r.subject_habit_id} /><input type="hidden" name="note" value={r.field_note_id ?? ""} />
          <div className="flex flex-wrap items-center gap-3"><Go intent="report.resolve">Mark as resolved</Go><Go intent="report.dismiss" quiet>Dismiss</Go>
            {live && <ConfirmButton intent="report.takedown" label={r.field_note_id ? "Take down the note" : "Take down the entry"} confirm="Take it down" />}</div>
        </AdminForm>
      ) : <p className="meta mt-3">{r.status === "resolved" ? "Resolved" : "Dismissed"}</p>}
    </li>
  );
}

export function CategoryEditor({ category: c }: { category?: Category }) {
  return (
    <li className="border-t border-stock py-5">
      <AdminForm key={c ? `${c.name}|${c.code}|${c.description}` : "new"} className="grid items-end gap-4 md:grid-cols-[5rem_minmax(0,1fr)_minmax(0,2fr)_auto]">
        <input type="hidden" name="id" value={c?.id ?? ""} />
        <Label text="Code"><input name="code" defaultValue={c?.code} maxLength={3} required className="field font-mono uppercase" /></Label>
        <Label text="Name"><input name="name" defaultValue={c?.name} maxLength={60} required className="field" /></Label>
        <Label text="Description"><input name="description" defaultValue={c?.description} maxLength={300} className="field" /></Label>
        <div className="flex items-center gap-4"><Go intent="category.save" quiet={!!c}>{c ? "Save" : "Add classification"}</Go>{c && c.count === 0 && <ConfirmButton intent="category.delete" label="Delete" confirm="Delete" />}</div>
      </AdminForm>
    </li>
  );
}

export function TagEditor({ tag, count }: { tag: string; count: number }) {
  return (
    <li className="border-t border-stock py-3">
      <AdminForm>
        <input type="hidden" name="from" value={tag} />
        <div className="flex flex-wrap items-center gap-3"><span className="meta w-20">{count} {count === 1 ? "entry" : "entries"}</span>
          <input name="to" aria-label={`Rename ${tag}`} defaultValue={tag} maxLength={30} className="field !w-56 !py-2" /><Go intent="tag.rename" quiet>Rename</Go><ConfirmButton intent="tag.remove" label="Remove" confirm="Remove everywhere" /></div>
      </AdminForm>
    </li>
  );
}

export function Statistics({ o, categories }: { o: AdminOverview; categories: Category[] }) {
  const groups: [string, [string, number][]][] = [
    ["Entries", [["Published", o.habits.approved], ["of which curated", o.habits.curated], ["of which contributed", o.habits.contributed], ["Waiting for review", o.habits.pending], ["Rejected", o.habits.rejected]]],
    ["Field notes", [["Published", o.notes.approved], ["Waiting for review", o.notes.pending], ["Rejected", o.notes.rejected]]],
    ["Last seven days", [["Habits received", o.recent.habits], ["Notes received", o.recent.notes], ["Acknowledgements", o.recent.acknowledgements]]],
    ["Overall", [["Acknowledgements", o.acknowledgements], ["Open reports", o.reports.open], ["Closed reports", o.reports.closed]]],
    ["Published by classification", categories.map((c) => [c.name, c.count])],
  ];
  return (
    <div className="grid gap-x-12 gap-y-10 md:grid-cols-2">
      {groups.map(([title, rows]) => (
        <section key={title}><h2 className="mb-3 text-entry">{title}</h2>
          <dl className="border-t border-ink">{rows.map(([k, v]) => <div key={k} className="flex justify-between border-b border-stock py-2 text-small"><dt>{k}</dt><dd className="font-mono">{v}</dd></div>)}</dl></section>
      ))}
    </div>
  );
}

export const STATUSES: Status[] = ["pending", "approved", "rejected"];
