import "server-only";
import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/db";
import { lessons } from "@/db/schema";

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

// Newest lessons first, for the home page. (Milestone 5 adds search,
// categories and "popular".)
export async function getRecentLessons(limit = 12) {
  "use cache";
  cacheTag(LESSONS_TAG);
  cacheLife("hours");

  return db
    .select({ slug: lessons.slug, title: lessons.title, category: lessons.category, tldr: lessons.tldr })
    .from(lessons)
    .where(eq(lessons.status, "published"))
    .orderBy(desc(lessons.createdAt))
    .limit(limit);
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
