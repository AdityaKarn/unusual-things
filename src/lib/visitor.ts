import "server-only";
import { randomUUID } from "node:crypto";
import { cookies, headers } from "next/headers";
import { keyed, safeEqual } from "./config";

const COOKIE = "index_visitor";
const UUID = /^[0-9a-f-]{36}$/;

/** A random id in a first-party cookie. Only a keyed hash of it ever reaches the database. */
export async function visitorHash({ create }: { create: boolean }): Promise<string | null> {
  const jar = await cookies();
  let id = jar.get(COOKIE)?.value;
  if (!id || !UUID.test(id)) {
    if (!create) return null;
    id = randomUUID();
    jar.set(COOKIE, id, {
      httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production" && process.env.INDEX_LOCAL_MODE !== "1",
      path: "/", maxAge: 60 * 60 * 24 * 365,
    });
  }
  return keyed("visitor", id);
}

/** Rate limiting key: a keyed hash of the address, deleted after two days. */
export async function clientHash() {
  const h = await headers();
  const ip = h.get("x-real-ip") || h.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
  return keyed("client", ip);
}

const MIN_AGE = 2_000;
const MAX_AGE = 1000 * 60 * 60 * 12;

/** Signed timestamp placed in each form, so forms posted instantly or replayed later are refused. */
export function issueFormToken() {
  const at = Date.now().toString(36);
  return `${at}.${keyed("form", at).slice(0, 32)}`;
}
export function checkFormToken(token: string): "ok" | "fast" | "stale" {
  const [at, sig] = token.split(".");
  if (!at || !sig || !safeEqual(sig, keyed("form", at).slice(0, 32))) return "stale";
  const age = Date.now() - Number.parseInt(at, 36);
  return age < MIN_AGE ? "fast" : age > MAX_AGE ? "stale" : "ok";
}
