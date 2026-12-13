import "dotenv/config";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Pool } from "pg";

async function main() {
  const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
  if (!url) {
    console.log("[migrate] DATABASE_URL not set — skipping migrations.");
    return;
  }
  const pool = new Pool({ connectionString: url, max: 1 });
  const t0 = Date.now();
  await migrate(drizzle(pool), { migrationsFolder: "drizzle" });
  await pool.end();
  console.log(`[migrate] schema up to date (${Date.now() - t0}ms)`);
}

main().catch((err) => {
  console.error("[migrate] failed", err);
  process.exit(1);
});
