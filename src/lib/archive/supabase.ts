import "server-only";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { supabaseKey, supabaseUrl } from "@/lib/config";
import { ArchiveError, toArchiveError } from "./errors";

/** Visitor access: publishable key, no session, row level security applies. */
const publicClient = () =>
  createClient(supabaseUrl, supabaseKey, { auth: { persistSession: false, autoRefreshToken: false } });

/** Administrator access: the same key plus the signed-in user's session cookies. */
export async function sessionClient() {
  const jar = await cookies();
  return createServerClient(supabaseUrl, supabaseKey, {
    cookieOptions: { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax" },
    cookies: {
      getAll: () => jar.getAll(),
      setAll: (all) => {
        try {
          all.forEach(({ name, value, options }) => jar.set(name, value, options));
        } catch {
          // Server Components cannot set cookies. src/proxy.ts refreshes the session instead.
        }
      },
    },
  });
}

export async function supabaseRpc<T>(name: string, args: Record<string, unknown>, asAdmin: boolean): Promise<T> {
  const client = asAdmin ? await sessionClient() : publicClient();
  const { data, error, status } = await client.rpc(name, args);
  if (error) throw status === 0 ? new ArchiveError("unavailable", error.message) : toArchiveError(error);
  return data as T;
}
