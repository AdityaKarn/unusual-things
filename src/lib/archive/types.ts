export type Habit = {
  id: string;
  archive_number: string;
  title: string;
  slug: string;
  description: string;
  tags: string[];
  contributor_alias: string | null;
  is_curated: boolean;
  acknowledgement_count: number;
  approved_at: string;
  category_id: string;
  category_name: string;
  category_slug: string;
  category_code: string;
};
export type FieldNote = { id: string; content: string; contributor_alias: string | null; created_at: string };
export type HabitRecord = { habit: Habit; notes: FieldNote[]; related: Habit[] };
export type HabitPage = { total: number; items: Habit[] };
export type Category = {
  id: string; name: string; slug: string; code: string; description: string; position: number; count: number; acknowledgements: number;
};
export type Overview = {
  total: number; curated: number; acknowledgements: number; field_notes: number; last_documented: string | null;
  categories: Category[];
  tags: { tag: string; count: number }[];
};

export type Status = "pending" | "approved" | "rejected";
export type AdminHabit = Omit<Habit, "archive_number" | "approved_at" | "category_slug"> & {
  archive_number: string | null; approved_at: string | null; additional_context: string | null;
  is_anonymous: boolean; status: Status; featured_at: string | null; created_at: string;
};
export type AdminNote = FieldNote & {
  habit_id: string; status: Status; habit_title: string; habit_slug: string; archive_number: string | null; habit_status: Status;
};
export type AdminReport = {
  id: string; reason: string; status: "open" | "resolved" | "dismissed"; created_at: string; field_note_id: string | null;
  subject_habit_id: string; habit_title: string; habit_slug: string; archive_number: string | null; habit_status: Status;
  note_content: string | null; note_status: Status | null;
};
export type AdminOverview = {
  habits: { pending: number; approved: number; rejected: number; curated: number; contributed: number };
  notes: { pending: number; approved: number; rejected: number };
  reports: { open: number; closed: number };
  acknowledgements: number;
  recent: { habits: number; notes: number; acknowledgements: number };
};
