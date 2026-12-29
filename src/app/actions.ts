"use server";

import { z } from "zod";
import { gated } from "@/lib/archive";
import { ArchiveError, ERROR_COPY } from "@/lib/archive/errors";
import { checkFormToken, clientHash } from "@/lib/visitor";

export type FormState = {
  status: "idle" | "received" | "error";
  message?: string;
  errors?: Record<string, string>;
  values?: Record<string, string>;
};

const text = (min: number, max: number, short: string) =>
  z.string().trim().min(min, short).max(max, `Please keep this under ${max} characters.`)
    .refine((v) => (v.match(/https?:\/\/|www\./gi)?.length ?? 0) === 0, "Links are not accepted here.");
const alias = z.string().trim().max(60, "Please keep this under 60 characters.");

const habitSchema = z.object({
  title: text(3, 90, "Give the habit a short title."),
  description: text(20, 900, "A little more detail, please. At least 20 characters."),
  category: z.string().regex(/^[a-z0-9-]{2,80}$/, "Choose the closest classification."),
  context: z.string().trim().max(1200, "Please keep this under 1200 characters."),
  alias,
  anonymous: z.boolean(),
});
const noteSchema = z.object({ habit: z.uuid(), content: text(5, 600, "Say a little more. At least 5 characters."), alias });
const reportSchema = z.object({
  habit: z.union([z.uuid(), z.literal("")]),
  note: z.union([z.uuid(), z.literal("")]),
  reason: z.string().trim().min(5, "Tell us briefly what is wrong.").max(500, "Please keep this under 500 characters."),
});

async function receive<T>(form: FormData, schema: z.ZodType<T>, raw: Record<string, unknown>, send: (v: T) => Promise<unknown>): Promise<FormState> {
  const values = Object.fromEntries([...form.entries()].filter((e): e is [string, string] => typeof e[1] === "string" && !e[0].startsWith("$")));
  // Hidden from people, irresistible to robots. Robots are told everything went well.
  if (values.website) return { status: "received" };

  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    const errors: Record<string, string> = {};
    for (const issue of parsed.error.issues) errors[String(issue.path[0])] ??= issue.message;
    return { status: "error", message: "Not quite ready for the archive. Please check the marked fields.", errors, values };
  }
  const token = checkFormToken(values.token ?? "");
  if (token !== "ok") {
    return { status: "error", values, message: token === "fast"
      ? "That was remarkably quick. Please press the button once more."
      : "This page has been open for a long time. Reload it and send the form again." };
  }
  try {
    await send(parsed.data);
    return { status: "received" };
  } catch (e) {
    if (!(e instanceof ArchiveError) || e.code === "unavailable" || e.code === "forbidden") console.error("Submission failed:", e);
    return { status: "error", values, message: ERROR_COPY[e instanceof ArchiveError ? e.code : "unavailable"] };
  }
}

const field = (f: FormData, n: string) => String(f.get(n) ?? "");

export async function submitHabit(_: FormState, f: FormData) {
  const raw = { title: field(f, "title"), description: field(f, "description"), category: field(f, "category"),
    context: field(f, "context"), alias: field(f, "alias"), anonymous: f.get("anonymous") === "on" };
  return receive(f, habitSchema, raw, async (v) =>
    gated("submit_habit", { p_client: await clientHash(), p_title: v.title, p_description: v.description, p_category: v.category,
      p_context: v.context || null, p_alias: v.anonymous ? null : v.alias || null, p_anonymous: v.anonymous || !v.alias }));
}

export async function submitFieldNote(_: FormState, f: FormData) {
  return receive(f, noteSchema, { habit: field(f, "habit"), content: field(f, "content"), alias: field(f, "alias") }, async (v) =>
    gated("submit_field_note", { p_client: await clientHash(), p_habit: v.habit, p_content: v.content, p_alias: v.alias || null }));
}

export async function submitReport(_: FormState, f: FormData) {
  return receive(f, reportSchema, { habit: field(f, "habit"), note: field(f, "note"), reason: field(f, "reason") }, async (v) =>
    gated("submit_report", { p_client: await clientHash(), p_reason: v.reason, p_habit: v.habit || null, p_note: v.note || null }));
}
