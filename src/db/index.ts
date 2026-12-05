// "server-only" makes the build fail if a Client Component ever imports this
// file, so database code (and DATABASE_URL) can never reach the browser.
import "server-only";

import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is missing. Copy .env.example to .env.local.");
}

// In development, Next.js re-runs modules on every hot reload. Without this,
// each reload would open a brand new connection pool until Postgres runs out
// of connections. So we stash the pool on globalThis and reuse it.
const globalForDb = globalThis as unknown as { pgPool?: Pool };

const pool =
  globalForDb.pgPool ??
  new Pool({
    connectionString: process.env.DATABASE_URL,
    connectionTimeoutMillis: 5_000, // fail fast instead of hanging if the DB is down
  });

if (process.env.NODE_ENV !== "production") globalForDb.pgPool = pool;

// `db` is what the rest of the app imports to run queries.
export const db = drizzle({ client: pool, schema });
