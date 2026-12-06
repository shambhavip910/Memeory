import "server-only";
import { and, count, desc, eq, ilike, inArray, or, sql } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/db";
import { type LessonMeme, lessons } from "@/db/schema";
import type { LessonCategory } from "@/lib/lessons/content";

// Reading lessons.
//
// CACHING ("use cache"): a lesson is written once and then read by everyone,
// so we save the result instead of asking the database on every visit.
// Each saved result gets a label (cacheTag). When a lesson is created or
// changed, the Server Action calls updateTag(...) with the same label and
// the next visitor gets fresh data.
//   "lessons"         every list of lessons (home page, related topics)
//   "lesson-<slug>"   one lesson's page
export const LESSONS_TAG = "lessons";
export const lessonTag = (slug: string) => `lesson-${slug}`;

// One published lesson, or null. "Not found" is cached too; that's fine
// because generating the lesson calls updateTag(lessonTag(slug)).
export async function getLesson(slug: string) {
  "use cache";
  cacheTag(lessonTag(slug));
  cacheLife("days");

  const [lesson] = await db
    .select()
    .from(lessons)
    .where(and(eq(lessons.slug, slug), eq(lessons.status, "published")));
  return lesson ?? null;
}

// Titles for the "Related topics" links. Slugs without a lesson yet are
// left out here; the page still links to them (so they can be generated).
export async function getLessonTitles(slugs: string[]) {
  "use cache";
  cacheTag(LESSONS_TAG);
  cacheLife("days");

  if (slugs.length === 0) return [];
  return db
    .select({ slug: lessons.slug, title: lessons.title })
    .from(lessons)
    .where(and(inArray(lessons.slug, slugs), eq(lessons.status, "published")));
}

// What a lesson card shows: the basics plus the first section's meme as a
// thumbnail. (sections->0->'meme' asks Postgres for just that bit of the
// jsonb, not the whole lesson.)
const cardFields = {
  slug: lessons.slug,
  title: lessons.title,
  category: lessons.category,
  tldr: lessons.tldr,
  generatedBy: lessons.generatedBy,
  firstMeme: sql<LessonMeme | null>`${lessons.sections}->0->'meme'`,
};
export type LessonCard = { slug: string; title: string; category: string; tldr: string; generatedBy: string; firstMeme: LessonMeme | null };

const published = eq(lessons.status, "published");

// Newest first ("Recently added" on the home page).
export async function getRecentLessons(limit = 6): Promise<LessonCard[]> {
  "use cache";
  cacheTag(LESSONS_TAG);
  cacheLife("hours");

  return db.select(cardFields).from(lessons).where(published).orderBy(desc(lessons.createdAt)).limit(limit);
}

// Most viewed first ("Popular topics"). View counts change all the time but
// don't refresh the cache, so this list is at most an hour old. Fine for a
// "popular" list.
export async function getPopularLessons(limit = 6): Promise<LessonCard[]> {
  "use cache";
  cacheTag(LESSONS_TAG);
  cacheLife("hours");

  return db
    .select(cardFields)
    .from(lessons)
    .where(published)
    .orderBy(desc(lessons.views), desc(lessons.createdAt))
    .limit(limit);
}

// Every lesson in one category, A to Z (the browse pages).
export async function getLessonsByCategory(category: LessonCategory): Promise<LessonCard[]> {
  "use cache";
  cacheTag(LESSONS_TAG);
  cacheLife("hours");

  return db
    .select(cardFields)
    .from(lessons)
    .where(and(published, eq(lessons.category, category)))
    .orderBy(lessons.title);
}

// How many lessons each category has: { "Databases": 2, ... }
export async function getCategoryCounts(): Promise<Record<string, number>> {
  "use cache";
  cacheTag(LESSONS_TAG);
  cacheLife("hours");

  const rows = await db
    .select({ category: lessons.category, total: count() })
    .from(lessons)
    .where(published)
    .groupBy(lessons.category);
  return Object.fromEntries(rows.map((row) => [row.category, row.total]));
}

// SEARCH SUGGESTIONS for the search box: lessons whose title or slug contains
// what was typed. Titles that START with it come first, then popular ones.
// Cached per search text, so popular searches don't hit the database.
export async function searchLessons(query: string) {
  "use cache";
  cacheTag(LESSONS_TAG);
  cacheLife("hours");

  // % and _ are wildcards in LIKE; escape them so "100%" means "100%".
  const text = query.trim().replace(/[\\%_]/g, (c) => `\\${c}`);
  if (text.length < 2) return [];

  return db
    .select({ slug: lessons.slug, title: lessons.title, category: lessons.category })
    .from(lessons)
    .where(and(published, or(ilike(lessons.title, `%${text}%`), ilike(lessons.slug, `%${text.replace(/\s+/g, "-")}%`))))
    .orderBy(sql`${lessons.title} ilike ${`${text}%`} desc`, desc(lessons.views))
    .limit(6);
}

// +1 view. Called with after() so it runs once the page has been sent and
// never slows the visitor down. Not cached and doesn't refresh any cache:
// view counts don't need to be live.
export async function incrementViews(slug: string) {
  await db
    .update(lessons)
    // Keep updated_at as it is: a view isn't an edit ("Last updated" on the page).
    .set({ views: sql`${lessons.views} + 1`, updatedAt: sql`${lessons.updatedAt}` })
    .where(eq(lessons.slug, slug));
}

// Every published lesson's slug and last change, for /sitemap.xml.
export async function getLessonsForSitemap() {
  "use cache";
  cacheTag(LESSONS_TAG);
  cacheLife("hours");

  return db.select({ slug: lessons.slug, updatedAt: lessons.updatedAt }).from(lessons).where(published);
}
