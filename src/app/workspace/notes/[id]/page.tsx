import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ConfirmButton } from "@/components/confirm-button";
import { requireUser } from "@/lib/session";
import { getNote } from "@/lib/workspace";
import { deleteNote } from "../../actions";
import { NoteEditor } from "../../note-editor";

export const metadata: Metadata = { title: "Note", robots: { index: false } };

// /workspace/notes/<id>: view and edit one of YOUR notes. Someone else's
// note id gives a 404, exactly like a note that doesn't exist, so nobody
// can even find out which ids exist.
export default function NotePage({ params }: PageProps<"/workspace/notes/[id]">) {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Suspense fallback={<p className="text-muted-foreground">Loading note…</p>}>
        <NoteView params={params} />
      </Suspense>
    </div>
  );
}

async function NoteView({ params }: Pick<PageProps<"/workspace/notes/[id]">, "params">) {
  const { id } = await params;
  const user = await requireUser(`/workspace/notes/${id}`);
  const note = await getNote(user.id, id);
  if (!note) notFound();

  return (
    <>
      <div className="flex items-start justify-between gap-4">
        <h1 className="text-4xl font-extrabold">Edit note</h1>
        <form action={deleteNote}>
          <input type="hidden" name="id" value={note.id} />
          <ConfirmButton
            message="Delete this note? This can't be undone."
            className="rounded-xl px-4 py-2 text-sm font-medium text-destructive hover:bg-destructive/10"
          >
            Delete note
          </ConfirmButton>
        </form>
      </div>
      <NoteEditor note={note} />
    </>
  );
}
