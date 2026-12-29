import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

export const supabaseUrl = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || "";
export const supabaseKey =
  process.env.SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || "";

export const isLocalMode = !supabaseUrl || !supabaseKey;

export function assertLocalModeAllowed() {
  if (process.env.VERCEL || (process.env.NODE_ENV === "production" && process.env.INDEX_LOCAL_MODE !== "1")) {
    throw new Error(
      "SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY are not set. Local mode is not production storage and is disabled here.",
    );
  }
}

export const siteUrl =
  process.env.SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "http://localhost:3000");

function secret() {
  const value = process.env.INDEX_SERVER_SECRET;
  if (value && value.length >= 24) return value;
  if (isLocalMode) return "local-development-only-not-a-secret";
  throw new Error("INDEX_SERVER_SECRET is missing or shorter than 24 characters.");
}

/** Keyed hash. The purpose keeps the values used for different jobs unrelated. */
export function keyed(purpose: string, value = "") {
  return createHmac("sha256", secret()).update(`${purpose}:${value}`).digest("hex");
}

export function safeEqual(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export const gateToken = () => keyed("gate");
