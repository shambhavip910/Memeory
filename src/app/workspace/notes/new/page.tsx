import type { Metadata } from "next";
import { Suspense } from "react";
import { requireUser } from "@/lib/session";
import { NoteEditor } from "../../note-editor";

export const metadata: Metadata = { title: "New note", robots: { index: false } };

export default function NewNotePage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1 className="text-4xl font-extrabold">New note</h1>
      <Suspense fallback={<p className="text-muted-foreground">Loading…</p>}>
        <NewNote />
      </Suspense>
    </div>
  );
}

// Checking the login is request-time work, so it sits inside <Suspense>.
async function NewNote() {
  await requireUser("/workspace/notes/new");
  return <NoteEditor note={{ title: "", content: "", tags: [] }} />;
}
