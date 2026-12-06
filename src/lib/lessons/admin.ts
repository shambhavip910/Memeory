import "server-only";
import { and, count, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { feedback, type Lesson, type LessonVersionContent, lessons, lessonVersions, user } from "@/db/schema";
import type { LessonContent } from "@/lib/lessons/content";

// Admin-only lesson data. Callers must check requireAdmin() first.
// Not cached: admins should always see the latest state, hidden lessons too.

export async function getAllLessonsForAdmin() {
  return db
    .select({
      slug: lessons.slug,
      title: lessons.title,
      category: lessons.category,
      status: lessons.status,
      version: lessons.version,
      views: lessons.views,
      generatedBy: lessons.generatedBy,
      updatedAt: lessons.updatedAt,
    })
    .from(lessons)
    .orderBy(desc(lessons.updatedAt));
}

// Pending feedback per lesson: { docker: 2 }
export async function getPendingFeedbackCounts() {
  const rows = await db
    .select({ slug: feedback.lessonSlug, total: count() })
    .from(feedback)
    .where(eq(feedback.status, "pending"))
    .groupBy(feedback.lessonSlug);
  return Object.fromEntries(rows.map((row) => [row.slug, row.total]));
}

export async function getLessonForAdmin(slug: string) {
  const [lesson] = await db.select().from(lessons).where(eq(lessons.slug, slug));
  return lesson ?? null;
}

export async function getLessonVersions(slug: string) {
  return db
    .select({
      id: lessonVersions.id,
      version: lessonVersions.version,
      content: lessonVersions.content,
      generatedBy: lessonVersions.generatedBy,
      replacedAt: lessonVersions.createdAt,
      replacedBy: user.name,
    })
    .from(lessonVersions)
    .leftJoin(user, eq(user.id, lessonVersions.replacedBy))
    .where(eq(lessonVersions.lessonSlug, slug))
    .orderBy(desc(lessonVersions.version));
}

// Just the content part of a lesson (what versions store).
export function contentOf(lesson: Lesson): LessonVersionContent {
  const { title, category, tldr, eli5, sections, example, keyTerms, takeaways, relatedSlugs } = lesson;
  return { title, category, tldr, eli5, sections, example, keyTerms, takeaways, relatedSlugs };
}

// PUBLISH new content for a lesson, keeping the old one for rollback.
// A TRANSACTION: both steps happen together or not at all, so we can never
// end up with the old version lost but the new one not saved.
export async function publishLessonContent(
  slug: string,
  content: LessonContent | LessonVersionContent,
  generatedBy: string,
  adminId: string,
) {
  return db.transaction(async (tx) => {
    // "for update" locks the row, so two admins publishing at the same
    // moment take turns instead of both reading version 3.
    const [current] = await tx.select().from(lessons).where(eq(lessons.slug, slug)).for("update");
    if (!current) return false;

    await tx.insert(lessonVersions).values({
      lessonSlug: slug,
      version: current.version,
      content: contentOf(current),
      generatedBy: current.generatedBy,
      replacedBy: adminId,
    });
    await tx
      .update(lessons)
      .set({ ...content, generatedBy, version: current.version + 1 })
      .where(eq(lessons.slug, slug));
    return true;
  });
}

export async function getVersion(slug: string, versionId: string) {
  if (!/^[0-9a-f-]{36}$/i.test(versionId)) return null;
  const [row] = await db
    .select()
    .from(lessonVersions)
    .where(and(eq(lessonVersions.id, versionId), eq(lessonVersions.lessonSlug, slug)));
  return row ?? null;
}
