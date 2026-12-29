import "server-only";
import { createHash } from "node:crypto";
import { mkdir, readdir, readFile } from "node:fs/promises";
import path from "node:path";
import type { PGlite } from "@electric-sql/pglite";
import { assertLocalModeAllowed, gateToken } from "@/lib/config";
import { toArchiveError } from "./errors";

/**
 * LOCAL DEVELOPMENT MODE.
 * Runs the real Supabase migrations in an embedded Postgres, under the same roles
 * and row level security, so features behave as they will in production.
 */
export const LOCAL_ADMIN_ID = "00000000-0000-4000-8000-000000000001";

const store = globalThis as unknown as { __localArchive?: Promise<PGlite> };

async function open(): Promise<PGlite> {
  assertLocalModeAllowed();
  const root = path.join(/* turbopackIgnore: true */ process.cwd(), "supabase");
  const migrations = (await readdir(path.join(root, "migrations"))).filter((f) => f.endsWith(".sql")).sort();
  const files = ["local/000_supabase_shim.sql", ...migrations.map((f) => `migrations/${f}`), "seed.sql"];
  const sql = await Promise.all(files.map((f) => readFile(path.join(root, f), "utf8")));

  // A changed schema or seed gets a fresh database instead of a half-migrated one.
  const version = createHash("sha256").update(sql.join("\n")).digest("hex").slice(0, 12);
  const base = process.env.LOCAL_ARCHIVE_DIR || path.join(/* turbopackIgnore: true */ process.cwd(), ".local-archive");
  await mkdir(base, { recursive: true });

  const { PGlite } = await import("@electric-sql/pglite");
  const db = new PGlite(path.join(base, version));
  const ready = await db.query<{ ok: boolean }>("select to_regclass('public.local_ready') is not null as ok");
  if (!ready.rows[0].ok) {
    await db.transaction(async (tx) => {
      for (const s of sql) await tx.exec(s);
      await tx.query("insert into auth.users (id, email) values ($1, 'local@localhost')", [LOCAL_ADMIN_ID]);
      await tx.query("insert into public.admin_users (user_id) values ($1)", [LOCAL_ADMIN_ID]);
      await tx.exec("create table public.local_ready ()");
    });
  }
  const hash = createHash("sha256").update(gateToken()).digest("hex");
  await db.query(
    "insert into private.settings values ('gate_sha256', $1) on conflict (key) do update set value = excluded.value",
    [hash],
  );
  return db;
}

export async function localRpc<T>(name: string, args: Record<string, unknown>, asAdmin: boolean): Promise<T> {
  store.__localArchive ??= open().catch((e) => {
    store.__localArchive = undefined;
    throw e;
  });
  const db = await store.__localArchive;
  const keys = Object.keys(args);
  const call = `select public.${name}(${keys.map((k, i) => `${k} => $${i + 1}`).join(", ")}) as result`;
  try {
    return await db.transaction(async (tx) => {
      await tx.exec(`set local role ${asAdmin ? "authenticated" : "anon"}`);
      if (asAdmin) {
        await tx.query("select set_config('request.jwt.claims', $1, true)", [JSON.stringify({ sub: LOCAL_ADMIN_ID })]);
      }
      const { rows } = await tx.query<{ result: T }>(call, Object.values(args));
      return rows[0].result;
    });
  } catch (e) {
    throw toArchiveError(e as { message?: string; code?: string });
  }
}
