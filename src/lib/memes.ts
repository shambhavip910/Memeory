import "server-only";
import { asc, desc, eq } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/db";
import { memeTemplates } from "@/db/schema";

// Reading the meme library.
//
// CACHING ("use cache"): the active templates are the same for every visitor
// and change only when an admin edits the library. So we save the result and
// reuse it instead of asking the database on every request.
// cacheTag("memes") puts a label on the saved result; when an admin changes a
// template, the Server Action calls updateTag("memes") and the next request
// gets fresh data.
export const MEMES_TAG = "memes";

// Templates the AI may choose from (Milestone 4) and the home page shows.
export async function getActiveMemeTemplates() {
  "use cache";
  cacheTag(MEMES_TAG);
  cacheLife("days"); // safe to keep long: updateTag refreshes it on every edit

  return db
    .select()
    .from(memeTemplates)
    .where(eq(memeTemplates.active, true))
    .orderBy(asc(memeTemplates.name));
}

// Every template, active or not, newest first. Admin pages only, so no cache:
// admins should always see the latest state.
export async function getAllMemeTemplates() {
  return db.select().from(memeTemplates).orderBy(desc(memeTemplates.createdAt));
}

export async function getMemeTemplate(id: string) {
  const [template] = await db.select().from(memeTemplates).where(eq(memeTemplates.id, id));
  return template ?? null;
}

// Every template, including deactivated ones, for drawing lessons: a lesson
// written last month may use a meme an admin has since switched off, and it
// should still show. (Templates are never deleted, only deactivated.)
export async function getMemeTemplatesForLessons() {
  "use cache";
  cacheTag(MEMES_TAG);
  cacheLife("days");

  const all = await db.select().from(memeTemplates);
  // A plain object (id -> template), so lookups are easy: templates["bug-hunt"]
  return Object.fromEntries(all.map((template) => [template.id, template]));
}
