import { type NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";

// PROXY (called "middleware" before Next.js 16): runs BEFORE a page renders,
// for every URL that matches `config.matcher` below. It can redirect or
// rewrite the request before any page code runs.
//
// Here: only admins get into /admin.
//   - not logged in   -> /login?next=/admin
//   - logged in user  -> home page
//
// Proxy is the first gate, not the only one: the admin page and every admin
// Server Action check again with requireAdmin() (src/lib/session.ts).
export async function proxy(request: NextRequest) {
  // Proxy runs on the Node.js runtime, so it can ask Better Auth to look the
  // session up in the database (the cookie alone can't tell us the role).
  const session = await auth.api.getSession({ headers: request.headers });

  if (!session) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", request.nextUrl.pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (session.user.role !== "admin") {
    return NextResponse.redirect(new URL("/", request.url));
  }

  return NextResponse.next();
}

// Only run for /admin and everything below it (/admin/feedback, ...).
export const config = {
  matcher: ["/admin", "/admin/:path*"],
};
