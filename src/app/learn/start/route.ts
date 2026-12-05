import type { NextRequest } from "next/server";
import { redirect } from "next/navigation";
import { toSlug } from "@/lib/lessons/content";

// ROUTE HANDLER: a route.ts file answers HTTP requests directly, with no page.
// The home page's topic box is a plain GET form pointing here:
//   /learn/start?topic=React Hooks  ->  redirect to /learn/react-hooks
// Doing it on the server means the box works even before JavaScript loads.
// (Milestone 5 adds live suggestions as you type.)
export function GET(request: NextRequest) {
  const topic = request.nextUrl.searchParams.get("topic") ?? "";
  const slug = toSlug(topic);
  redirect(slug ? `/learn/${slug}` : "/");
}
