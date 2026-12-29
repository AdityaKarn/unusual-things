import "server-only";
import { cache } from "react";
import { gateToken, isLocalMode } from "@/lib/config";
import type { ArchiveState } from "@/lib/filters";
import type { Habit, HabitPage, HabitRecord, Overview } from "./types";

/** The single door to the database. Supabase and local mode run identical SQL functions. */
export async function rpc<T>(name: string, args: Record<string, unknown> = {}, asAdmin = false): Promise<T> {
  if (isLocalMode) return (await import("./local")).localRpc<T>(name, args, asAdmin);
  return (await import("./supabase")).supabaseRpc<T>(name, args, asAdmin);
}

export const searchHabits = (s: ArchiveState, limit: number, offset = 0) =>
  rpc<HabitPage>("search_habits", {
    p_q: s.q, p_categories: s.categories, p_tags: s.tags, p_origin: s.origin, p_recent: s.recent,
    p_sort: s.sort, p_seed: s.seed, p_limit: limit, p_offset: offset,
  });

export const getHabit = cache((slug: string) => rpc<HabitRecord | null>("get_habit", { p_slug: slug }));
export const getOverview = cache(() => rpc<Overview>("archive_overview"));
export const getFeatured = () => rpc<Habit | null>("featured_habit");
export const getRandom = (count = 1, exclude: string[] = []) =>
  rpc<Habit[]>("random_habits", { p_count: count, p_exclude: exclude });

export const gated = <T>(name: string, args: Record<string, unknown>) => rpc<T>(name, { p_gate: gateToken(), ...args });
