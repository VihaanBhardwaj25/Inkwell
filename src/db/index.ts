import "server-only";
import { attachDatabasePool } from "@vercel/functions";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

const globalForDb = globalThis as unknown as { inkwellPool?: Pool };

function createPool() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is not set. Add it to .env.local or the Vercel project.");
  }
  return new Pool({ connectionString, max: 8, idleTimeoutMillis: 10_000 });
}

const pool = globalForDb.inkwellPool ?? createPool();
if (process.env.NODE_ENV !== "production") globalForDb.inkwellPool = pool;
// Lets Fluid Compute close idle clients before a function instance is suspended.
attachDatabasePool(pool);

export const db = drizzle(pool, { schema });
export type DB = typeof db;
export type Tx = Parameters<Parameters<DB["transaction"]>[0]>[0];
export { schema };
