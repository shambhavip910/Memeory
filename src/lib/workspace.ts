import "server-only";
import { and, arrayContains, desc, eq, ilike, or } from "drizzle-orm";
import { cache } from "react";
import { db } from "@/db";
import { lessons, notes, savedMemes } from "@/db/schema";

// Reading a user's PRIVATE workspace: notes and saved memes.
//
// Every function takes the userId and filters by it. That's what keeps the
// workspace private: there is no way to ask for "note 123" without also
// saying whose it must be.
//
// No "use cache" here: this data is different for every user and changes
// often, so it's simply read fresh on each request.

export async function getNotes(userId: string, { search, tag }: { search?: string; tag?: string } = {}) {
  const filters = [eq(notes.userId, userId)];
  if (search) {
    const text = `%${search.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
    filters.push(or(ilike(notes.title, text), ilike(notes.content, text))!);
  }
  if (tag) filters.push(arrayContains(notes.tags, [tag]));

  return db
    .select()
    .from(notes)
    .where(and(...filters))
    .orderBy(desc(notes.updatedAt));
}

// One note, only if it belongs to this user (otherwise null -> 404).
export async function getNote(userId: string, noteId: string) {
  if (!isNoteId(noteId)) return null; // not a valid id at all
  const [note] = await db
    .select()
    .from(notes)
    .where(and(eq(notes.id, noteId), eq(notes.userId, userId)));
  return note ?? null;
}

// All tags this user has used, for the tag filter.
export async function getNoteTags(userId: string) {
  const rows = await db.select({ tags: notes.tags }).from(notes).where(eq(notes.userId, userId));
  return [...new Set(rows.flatMap((row) => row.tags))].sort();
}

// Saved memes, newest first, with the lesson they came from.
export async function getSavedMemes(userId: string) {
  const rows = await db
    .select({
      lessonSlug: savedMemes.lessonSlug,
      sectionIndex: savedMemes.sectionIndex,
      savedAt: savedMemes.createdAt,
      lessonTitle: lessons.title,
      sections: lessons.sections,
    })
    .from(savedMemes)
    .innerJoin(lessons, eq(lessons.slug, savedMemes.lessonSlug))
    .where(eq(savedMemes.userId, userId))
    .orderBy(desc(savedMemes.createdAt));

  // Keep just the one section's meme (skip any that no longer exist).
  return rows.flatMap(({ sections, ...row }) => {
    const section = sections[row.sectionIndex];
    return section ? [{ ...row, heading: section.heading, meme: section.meme }] : [];
  });
}

// Which sections of one lesson this user saved, e.g. [0, 2].
// React's cache(): every "Save meme" button on the lesson page asks this,
// but the database is only asked once per request.
export const getSavedSectionIndexes = cache(async (userId: string, lessonSlug: string) => {
  const rows = await db
    .select({ sectionIndex: savedMemes.sectionIndex })
    .from(savedMemes)
    .where(and(eq(savedMemes.userId, userId), eq(savedMemes.lessonSlug, lessonSlug)));
  return rows.map((row) => row.sectionIndex);
});

// Note ids are UUIDs; anything else can't be a note (and would make
// Postgres complain), so we check before asking the database.
export function isNoteId(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}

// Turns "react, Hooks ,  react" into ["react", "hooks"].
export function parseTags(input: string) {
  return [
    ...new Set(
      input
        .split(",")
        .map((tag) => tag.trim().toLowerCase().replace(/\s+/g, "-").slice(0, 30))
        .filter(Boolean),
    ),
  ].slice(0, 10);
}
