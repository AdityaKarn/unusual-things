import type { FieldNote } from "@/lib/archive/types";
import { formatDate } from "@/lib/format";
import { ReportButton } from "./ReportButton";

export function FieldNoteList({ notes, token }: { notes: FieldNote[]; token: string }) {
  if (!notes.length) return <p className="mt-4 text-ink-soft">No field notes yet. The first is always the hardest.</p>;
  return (
    <ol className="mt-6 space-y-8">
      {notes.map((n, i) => (
        <li key={n.id} className="grid grid-cols-[2rem_1fr] gap-x-3">
          <span aria-hidden className="font-serif text-lead italic text-red">{i + 1}</span>
          <div>
            <p className="whitespace-pre-line break-words font-serif text-lead">{n.content}</p>
            <div className="mt-2 flex flex-wrap items-center gap-x-4 text-small text-ink-soft">
              <span>{n.contributor_alias ?? "Anonymous"}</span><time dateTime={n.created_at}>{formatDate(n.created_at)}</time>
              <ReportButton noteId={n.id} token={token} label="Report this note" />
            </div>
          </div>
        </li>
      ))}
    </ol>
  );
}
