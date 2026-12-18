import "server-only";
import { sql } from "drizzle-orm";
import { headers } from "next/headers";
import { db } from "@/db";

/**
 * Shared rate limiter backed by Postgres, so every serverless instance sees the same counts
 * (an in-memory Map only counts per instance). One small table, created on first use; rows older
 * than a day are pruned as we go. If the database is unreachable the limiter fails open so a
 * hiccup never locks shoppers out.
 */
let ready: Promise<unknown> | null = null;
function ensureTable() {
  ready ??= db
    .execute(sql`CREATE TABLE IF NOT EXISTS rate_limit_hits (key text NOT NULL, at timestamptz NOT NULL DEFAULT now())`)
    .then(() => db.execute(sql`CREATE INDEX IF NOT EXISTS rate_limit_hits_key_at ON rate_limit_hits (key, at)`))
    .catch((e) => {
      ready = null;
      throw e;
    });
  return ready;
}

/** How many hits `key` has had in the last `windowMs`. */
export async function countHits(key: string, windowMs: number): Promise<number> {
  try {
    await ensureTable();
    const since = new Date(Date.now() - windowMs);
    const res = await db.execute(sql`SELECT count(*)::int AS n FROM rate_limit_hits WHERE key = ${key} AND at > ${since}`);
    return Number((res.rows[0] as { n?: number } | undefined)?.n ?? 0);
  } catch {
    return 0;
  }
}

/** Record one hit for `key`. */
export async function recordHit(key: string): Promise<void> {
  try {
    await ensureTable();
    await db.execute(sql`INSERT INTO rate_limit_hits (key) VALUES (${key})`);
    if (Math.random() < 0.02) await db.execute(sql`DELETE FROM rate_limit_hits WHERE at < now() - interval '1 day'`);
  } catch {
    // fail open
  }
}

/** Count-then-record in one call: true when this hit goes over `max` in the window. */
export async function overLimit(key: string, max: number, windowMs: number): Promise<boolean> {
  const n = await countHits(key, windowMs);
  if (n >= max) return true;
  await recordHit(key);
  return false;
}

export async function clientIp(): Promise<string> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
}

export async function clearHits(key: string): Promise<void> {
  try {
    await ensureTable();
    await db.execute(sql`DELETE FROM rate_limit_hits WHERE key = ${key}`);
  } catch {
    // fail open
  }
}
