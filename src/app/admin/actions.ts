"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { adminRpc, signIn, signOut } from "@/lib/admin";
import { ArchiveError, ERROR_COPY } from "@/lib/archive/errors";

export type AdminState = { ok?: string; error?: string };

export async function login(_: AdminState, f: FormData): Promise<AdminState> {
  let accepted = false;
  try {
    accepted = await signIn(String(f.get("email") ?? "").trim(), String(f.get("password") ?? ""));
  } catch (e) {
    console.error("Sign-in failed:", e);
    return { error: ERROR_COPY.unavailable };
  }
  if (!accepted) return { error: "Those details were not recognised, or this account is not an administrator." };
  redirect("/admin");
}

export async function logout() {
  await signOut();
  redirect("/admin");
}

const id = z.uuid();
const habit = z.object({
  title: z.string().trim().min(3, "The title is too short.").max(90, "The title is too long."),
  description: z.string().trim().min(20, "The description is too short.").max(900, "The description is too long."),
  category: id,
  tags: z.string().max(400).transform((t) => t.split(",").map((x) => x.trim()).filter(Boolean)),
});
const category = z.object({
  name: z.string().trim().min(2, "The name is too short.").max(60, "The name is too long."),
  code: z.string().trim().regex(/^[a-zA-Z]{2,3}$/, "Codes are two or three letters."),
  description: z.string().trim().max(300, "The description is too long."),
});

/** Every admin button lands here. The button pressed says what to do. */
export async function moderate(_: AdminState, f: FormData): Promise<AdminState> {
  const get = (n: string) => String(f.get(n) ?? "");
  const intent = get("intent");
  try {
    const message = await run(intent, get, f);
    revalidatePath("/admin");
    return { ok: message };
  } catch (e) {
    if (e instanceof z.ZodError) return { error: e.issues[0].message };
    if (e instanceof ArchiveError) return { error: ERROR_COPY[e.code] };
    console.error(`Admin action ${intent} failed:`, e);
    return { error: e instanceof Error && e.message.startsWith("Not signed in") ? "Your session has ended. Please sign in again." : ERROR_COPY.unavailable };
  }
}

async function run(intent: string, get: (n: string) => string, f: FormData): Promise<string> {
  const target = () => id.parse(get("id"));
  const saveHabit = async () => {
    const v = habit.parse({ title: get("title"), description: get("description"), category: get("category"), tags: get("tags") });
    await adminRpc("admin_update_habit", { p_id: target(), p_title: v.title, p_description: v.description, p_category: v.category, p_tags: v.tags, p_curated: f.get("curated") === "on" });
  };
  const status = async (p_status: string) => adminRpc<{ archive_number: string | null }>("admin_set_habit_status", { p_id: target(), p_status });
  const noteStatus = (p_status: string) => adminRpc("admin_set_note_status", { p_id: target(), p_status });

  switch (intent) {
    case "habit.save": await saveHabit(); return "Saved.";
    case "habit.approve": { await saveHabit(); const r = await status("approved"); return `Published as ${r.archive_number}.`; }
    case "habit.reject": await status("rejected"); return "Moved to rejected.";
    case "habit.pending": await status("pending"); return "Returned to the queue.";
    case "habit.feature": await adminRpc("admin_feature_habit", { p_id: target(), p_on: true }); return "Now featured on the homepage.";
    case "habit.unfeature": await adminRpc("admin_feature_habit", { p_id: target(), p_on: false }); return "No longer featured.";
    case "habit.delete": await adminRpc("admin_delete_habit", { p_id: target() }); return "Deleted.";
    case "note.save": await adminRpc("admin_update_note", { p_id: target(), p_content: z.string().trim().min(5, "The note is too short.").max(600, "The note is too long.").parse(get("content")) }); return "Saved.";
    case "note.approve": await run("note.save", get, f); await noteStatus("approved"); return "Published.";
    case "note.reject": await noteStatus("rejected"); return "Moved to rejected.";
    case "note.delete": await adminRpc("admin_delete_note", { p_id: target() }); return "Deleted.";
    case "report.resolve": await adminRpc("admin_set_report_status", { p_id: target(), p_status: "resolved" }); return "Marked as resolved.";
    case "report.dismiss": await adminRpc("admin_set_report_status", { p_id: target(), p_status: "dismissed" }); return "Dismissed.";
    case "report.takedown": {
      const note = get("note");
      if (note) await adminRpc("admin_set_note_status", { p_id: id.parse(note), p_status: "rejected" });
      else await adminRpc("admin_set_habit_status", { p_id: id.parse(get("habit")), p_status: "rejected" });
      await adminRpc("admin_set_report_status", { p_id: target(), p_status: "resolved" });
      return "Taken down and resolved.";
    }
    case "category.save": {
      const v = category.parse({ name: get("name"), code: get("code"), description: get("description") });
      await adminRpc("admin_save_category", { p_id: get("id") ? target() : null, p_name: v.name, p_code: v.code, p_description: v.description });
      return "Saved.";
    }
    case "category.delete": await adminRpc("admin_delete_category", { p_id: target() }); return "Deleted.";
    case "tag.rename": case "tag.remove": {
      const to = intent === "tag.remove" ? "" : z.string().trim().min(1, "Give the tag a name, or remove it.").max(30).parse(get("to"));
      const r = await adminRpc<{ changed: number }>("admin_rename_tag", { p_from: get("from"), p_to: to });
      return `Updated ${r.changed} ${r.changed === 1 ? "entry" : "entries"}.`;
    }
    default: return "";
  }
}
