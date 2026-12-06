import type { NextRequest } from "next/server";
import { searchLessons } from "@/lib/lessons/queries";

// ROUTE HANDLER: /api/lessons/suggest?q=dock -> JSON list of matching lessons.
// The search box (a Client Component) calls this while you type.
//
// Why a Route Handler and not a Server Action? Server Actions are for
// CHANGING things (they always POST). Reading suggestions is a plain GET,
// and GET requests are what browsers and caches understand best.
export async function GET(request: NextRequest) {
  const query = (request.nextUrl.searchParams.get("q") ?? "").slice(0, 80);
  const results = await searchLessons(query); // cached per query ("use cache")
  return Response.json({ results });
}
