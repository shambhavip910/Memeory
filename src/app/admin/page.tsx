import { count } from "drizzle-orm";
import type { Metadata } from "next";
import { Suspense } from "react";
import { db } from "@/db";
import { lessons, memeTemplates, user } from "@/db/schema";
import { requireAdmin } from "@/lib/session";

export const metadata: Metadata = { title: "Admin" };

// /admin is guarded twice:
//   1. proxy.ts turns away anyone who isn't an admin before this page runs.
//   2. requireAdmin() below checks again, right next to the data.
// The full dashboard (feedback queue, meme library, facts) arrives in
// Milestone 7. For now it proves the role check works.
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
  const [[users], [memes], [lessonCount]] = await Promise.all([
    db.select({ total: count() }).from(user),
    db.select({ total: count() }).from(memeTemplates),
    db.select({ total: count() }).from(lessons),
  ]);

  return (
    <>
      <p className="text-lg text-muted-foreground">
        Hi {admin.name}, you&apos;re an admin. 👑 The full dashboard (feedback queue, facts) arrives in Milestone 7.
      </p>
      <ul className="grid gap-4 sm:grid-cols-3">
        <Stat label="Users" value={users.total} />
        <Stat label="Meme templates" value={memes.total} />
        <Stat label="Lessons" value={lessonCount.total} />
      </ul>
    </>
  );
}

function Stat({ label, value }: { label: string; value: number | string }) {
  return (
    <li className="liquid-glass rounded-3xl p-6">
      <p className="text-sm font-medium text-muted-foreground">{label}</p>
      <p className="mt-1 font-heading text-4xl font-extrabold">{value}</p>
    </li>
  );
}
