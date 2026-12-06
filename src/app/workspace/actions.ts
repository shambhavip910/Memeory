"use server";

// SERVER ACTIONS for the workspace. Each one:
//   1. checks who is logged in (never trust the browser)
//   2. only touches rows that belong to that user
//   3. refreshes the page (refresh()) or redirects.
//
// refresh() vs updateTag(): workspace data isn't cached ("use cache"), it's
// read fresh per request, so there's no cache tag to throw away. refresh()
// just tells the browser to re-render the current page with new data.

import { and, eq } from "drizzle-orm";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/db";
import { notes, savedMemes } from "@/db/schema";
import { getLesson } from "@/lib/lessons/queries";
import { getCurrentUser, requireUser } from "@/lib/session";
import { isNoteId, parseTags } from "@/lib/workspace";

export type NoteFormState = { error?: string };

const noteSchema = z.object({
  title: z.string().trim().min(1, "Give your note a title.").max(120, "Keep the title under 120 characters."),
  content: z.string().max(20000, "That note is too long (20,000 characters max)."),
  tags: z.string().max(400),
});

// Create (no id) or update (with id) a note.
export async function saveNote(_prev: NoteFormState, formData: FormData): Promise<NoteFormState> {
  const user = await requireUser("/workspace");
  const parsed = noteSchema.safeParse({
    title: formData.get("title"),
    content: formData.get("content") ?? "",
    tags: formData.get("tags") ?? "",
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const values = { title: parsed.data.title, content: parsed.data.content, tags: parseTags(parsed.data.tags) };
  const noteId = String(formData.get("id") ?? "");
  if (noteId && !isNoteId(noteId)) return { error: "That note doesn't exist anymore." };

  if (noteId) {
    // `where` checks the id AND the owner: you can't edit someone else's note
    // even if you guess its id.
    const updated = await db
      .update(notes)
      .set(values)
      .where(and(eq(notes.id, noteId), eq(notes.userId, user.id)))
      .returning({ id: notes.id });
    if (updated.length === 0) return { error: "That note doesn't exist anymore." };
  } else {
    await db.insert(notes).values({ ...values, userId: user.id });
  }
  redirect("/workspace?saved=1");
}

export async function deleteNote(formData: FormData) {
  const user = await requireUser("/workspace");
  const noteId = String(formData.get("id") ?? "");
  if (isNoteId(noteId)) {
    await db.delete(notes).where(and(eq(notes.id, noteId), eq(notes.userId, user.id)));
  }
  redirect("/workspace?deleted=1");
}

// "Save to workspace" on a lesson: a new note with the TL;DR and the
// takeaways, linked to the lesson. Then open it so you can add your own words.
export async function saveLessonToWorkspace(formData: FormData) {
  const slug = String(formData.get("slug") ?? "");
  const user = await requireUser(`/learn/${slug}`);
  const lesson = await getLesson(slug);
  if (!lesson) redirect("/workspace");

  const content = [
    `**TL;DR:** ${lesson.tldr}`,
    "",
    "## Key takeaways",
    ...lesson.takeaways.map((takeaway) => `- ${takeaway}`),
    "",
    "## My notes",
    "",
    "",
    `[Read the lesson](/learn/${slug})`,
  ].join("\n");

  const [note] = await db
    .insert(notes)
    .values({ userId: user.id, title: lesson.title, content, tags: [lesson.category.toLowerCase().replace(/[^a-z0-9]+/g, "-")], lessonSlug: slug })
    .returning({ id: notes.id });
  redirect(`/workspace/notes/${note.id}`);
}

// Save or un-save one lesson section's meme. Returns the new state, so the
// button can update without reloading the page.
export async function toggleSavedMeme(slug: string, sectionIndex: number): Promise<{ saved: boolean } | { error: string }> {
  const user = await getCurrentUser();
  if (!user) return { error: "Log in to save memes." };
  if (!Number.isInteger(sectionIndex) || sectionIndex < 0) return { error: "Unknown meme." };

  const lesson = await getLesson(slug);
  if (!lesson || !lesson.sections[sectionIndex]) return { error: "Unknown meme." };

  const where = and(
    eq(savedMemes.userId, user.id),
    eq(savedMemes.lessonSlug, slug),
    eq(savedMemes.sectionIndex, sectionIndex),
  );
  const removed = await db.delete(savedMemes).where(where).returning({ id: savedMemes.id });
  if (removed.length > 0) return { saved: false };

  // onConflictDoNothing: two quick clicks can't save it twice.
  await db.insert(savedMemes).values({ userId: user.id, lessonSlug: slug, sectionIndex }).onConflictDoNothing();
  return { saved: true };
}

// Remove a saved meme from the workspace page.
export async function unsaveMeme(formData: FormData) {
  const user = await requireUser("/workspace?tab=memes");
  await db
    .delete(savedMemes)
    .where(
      and(
        eq(savedMemes.userId, user.id),
        eq(savedMemes.lessonSlug, String(formData.get("slug"))),
        eq(savedMemes.sectionIndex, Number(formData.get("section"))),
      ),
    );
  refresh();
}
