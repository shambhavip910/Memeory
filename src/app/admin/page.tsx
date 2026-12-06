import { count, eq } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { db } from "@/db";
import { facts, feedback, lessons, memeTemplates, user } from "@/db/schema";
import { requireAdmin } from "@/lib/session";

export const metadata: Metadata = { title: "Admin" };

// /admin is guarded twice:
//   1. proxy.ts turns away anyone who isn't an admin before this page runs.
//   2. requireAdmin() below checks again, right next to the data.
export default function AdminPage() {
  return (
    <div className="space-y-8">
      <h1 className="text-4xl font-extrabold">Dashboard</h1>
      {/* Reading the session is request-time work, so it lives in <Suspense>. */}
      <Suspense fallback={<p className="text-muted-foreground">Loading…</p>}>
        <AdminDashboard />
      </Suspense>
    </div>
  );
}

async function AdminDashboard() {
  const admin = await requireAdmin();
  // Five small counts, asked in parallel (Promise.all) instead of one by one.
  const [[users], [lessonCount], [pending], [memes], [draftFacts]] = await Promise.all([
    db.select({ total: count() }).from(user),
    db.select({ total: count() }).from(lessons),
    db.select({ total: count() }).from(feedback).where(eq(feedback.status, "pending")),
    db.select({ total: count() }).from(memeTemplates),
    db.select({ total: count() }).from(facts).where(eq(facts.status, "draft")),
  ]);

  return (
    <>
      <p className="text-lg text-muted-foreground">Hi {admin.name} 👑</p>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Stat label="Users" value={users.total} />
        <Stat label="Lessons" value={lessonCount.total} href="/admin/lessons" />
        <Stat label="Pending feedback" value={pending.total} href="/admin/feedback" highlight={pending.total > 0} />
        <Stat label="Meme templates" value={memes.total} href="/admin/memes" />
        <Stat label="Draft facts to review" value={draftFacts.total} href="/admin/facts" highlight={draftFacts.total > 0} />
      </ul>
    </>
  );
}

function Stat({
  label,
  value,
  href,
  highlight = false,
}: {
  label: string;
  value: number;
  href?: "/admin/lessons" | "/admin/feedback" | "/admin/memes" | "/admin/facts";
  highlight?: boolean;
}) {
  const body = (
    <>
      <p className="text-sm font-medium text-muted-foreground">{label}</p>
      <p className={`mt-1 font-heading text-4xl font-extrabold ${highlight ? "text-primary" : ""}`}>{value}</p>
    </>
  );
  return (
    <li>
      {href ? (
        <Link href={href} className="liquid-glass block rounded-3xl p-6 transition-transform hover:-translate-y-1">
          {body}
        </Link>
      ) : (
        <div className="liquid-glass rounded-3xl p-6">{body}</div>
      )}
    </li>
  );
}
