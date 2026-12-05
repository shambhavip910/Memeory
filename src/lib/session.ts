import "server-only";
import { io } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { auth } from "@/lib/auth";

// DATA ACCESS LAYER (DAL): the ONLY place pages and Server Actions ask
// "who is logged in?". Keeping it in one file makes the security rules easy
// to check.
//
// Reading the session reads the request's cookies, so it is REQUEST-TIME
// data. With Cache Components, any component that calls these must sit inside
// a <Suspense> boundary (or be a Server Action / Route Handler).

// React's cache() remembers the answer for the rest of THIS request, so five
// components asking for the user cost one database lookup, not five.
export const getCurrentUser = cache(async () => {
  const requestHeaders = await headers();
  // io(): Better Auth checks the clock (new Date()) to see if the session has
  // expired. This tells Next.js "real I/O follows, never pre-build this".
  await io();
  const session = await auth.api.getSession({ headers: requestHeaders });
  return session?.user ?? null;
});

// For pages that need a logged-in user. Sends visitors to /login, then back.
export async function requireUser(returnTo: string) {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(returnTo)}`);
  return user;
}

// For admin-only pages and Server Actions. proxy.ts already guards /admin,
// but we check again right next to the data: never rely on one gate only.
export async function requireAdmin() {
  const user = await requireUser("/admin");
  if (user.role !== "admin") redirect("/");
  return user;
}
