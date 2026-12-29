import "server-only";
import { cookies } from "next/headers";
import { cache } from "react";
import { rpc } from "./archive";
import { isLocalMode, keyed, safeEqual } from "./config";

const COOKIE = "index_local_admin";
const HOURS = 8;

export const localPasswordMissing = () => isLocalMode && !process.env.LOCAL_ADMIN_PASSWORD;

export const isAdmin = cache(async (): Promise<boolean> => {
  if (isLocalMode) {
    const [until, sig] = ((await cookies()).get(COOKIE)?.value ?? "").split(".");
    return Boolean(until && sig) && Number(until) > Date.now() && safeEqual(sig, keyed("local-admin", until));
  }
  const { sessionClient } = await import("./archive/supabase");
  const { data } = await (await sessionClient()).auth.getUser();
  if (!data.user) return false;
  return (await rpc<{ is_admin: boolean }>("admin_check", {}, true)).is_admin;
});

export async function signIn(email: string, password: string): Promise<boolean> {
  if (isLocalMode) {
    const expected = process.env.LOCAL_ADMIN_PASSWORD;
    if (!expected || !safeEqual(keyed("password", password), keyed("password", expected))) return false;
    const until = String(Date.now() + HOURS * 3_600_000);
    (await cookies()).set(COOKIE, `${until}.${keyed("local-admin", until)}`, { httpOnly: true, sameSite: "strict", path: "/", maxAge: HOURS * 3600 });
    return true;
  }
  const { sessionClient } = await import("./archive/supabase");
  const client = await sessionClient();
  const { error } = await client.auth.signInWithPassword({ email, password });
  if (error) return false;
  const { data } = await client.rpc("admin_check");
  if (data?.is_admin) return true;
  await client.auth.signOut();
  return false;
}

export async function signOut() {
  if (isLocalMode) { (await cookies()).delete(COOKIE); return; }
  const { sessionClient } = await import("./archive/supabase");
  await (await sessionClient()).auth.signOut();
}

/** Local mode trusts its own cookie, so check it before borrowing the administrator role. */
export async function adminRpc<T>(name: string, args: Record<string, unknown> = {}): Promise<T> {
  if (!(await isAdmin())) throw new Error("Not signed in as an administrator.");
  return rpc<T>(name, args, true);
}
