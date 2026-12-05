import { sql } from "drizzle-orm";
import { connection } from "next/server";
import { db } from "@/db";

// ROUTE HANDLER: a file named route.ts inside /app becomes an HTTP endpoint.
// This one answers GET /api/health. It runs only on the server, so it can
// talk to the database safely. Visit http://localhost:3000/api/health.
export async function GET() {
  // CACHE COMPONENTS: by default Next.js tries to pre-build (prerender) GET
  // handlers at build time. connection() says "wait for a real request",
  // so the database is checked live every time instead of once during build.
  await connection();

  try {
    await db.execute(sql`select 1`);
    return Response.json({ ok: true, database: "connected" });
  } catch (error) {
    console.error("[health] database check failed:", error);
    return Response.json(
      { ok: false, database: "unreachable", hint: "Is it running? Try: npm run db:up" },
      { status: 503 },
    );
  }
}
