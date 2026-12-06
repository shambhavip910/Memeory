"use server";

// SERVER ACTIONS for fixing lessons (admin only). Every action starts with
// requireAdmin(): the proxy already guards /admin pages, but actions can be
// called directly, so they check again.

import { and, eq, sql } from "drizzle-orm";
import { refresh, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { feedback, lessons } from "@/db/schema";
import { contentOf, getLessonForAdmin, getVersion, publishLessonContent } from "@/lib/lessons/admin";
import type { LessonContent } from "@/lib/lessons/content";
import { repairAndCheck } from "@/lib/lessons/generate";
import { lessonTag, LESSONS_TAG } from "@/lib/lessons/queries";
import { aiWriterEnabled, lessonWriter, LessonWriterError } from "@/lib/lessons/writers";
import { getActiveMemeTemplates, getMemeTemplatesForLessons } from "@/lib/memes";
import { requireAdmin } from "@/lib/session";

// Lesson pages and lists are cached; after any change, throw those copies away.
function refreshLessonCaches(slug: string) {
  updateTag(lessonTag(slug));
  updateTag(LESSONS_TAG);
}

// Ask the AI for an improved DRAFT. Nothing is saved: the editor shows it
// as a preview, and the admin decides whether to publish it.
export async function regenerateLessonDraft(
  slug: string,
  instructions: string,
): Promise<{ draft: LessonContent } | { error: string }> {
  await requireAdmin();
  if (!aiWriterEnabled) {
    return { error: "Regenerating needs the AI writer. Set LESSON_WRITER=claude (see learnings.txt, Milestone 4)." };
  }
  const lesson = await getLessonForAdmin(slug);
  if (!lesson) return { error: "Lesson not found." };

  try {
    const templates = await getActiveMemeTemplates();
    const result = await lessonWriter.write({
      topic: lesson.title,
      templates,
      rewrite: { current: contentOf(lesson) as LessonContent, instructions: instructions.slice(0, 2000) },
    });
    if (result.kind === "not_tech") return { error: result.message };
    const checked = repairAndCheck(result.lesson, templates, slug);
    if (!checked.success) return { error: `The AI's draft broke the lesson rules: ${checked.error}` };
    return { draft: checked.data };
  } catch (error) {
    if (error instanceof LessonWriterError) return { error: error.message };
    console.error("[admin] regenerate failed:", error);
    return { error: "Regenerating failed. Please try again." };
  }
}

// Publish the edited (or regenerated) content. The previous version is kept.
export async function publishLessonEdit(input: {
  slug: string;
  content: LessonContent;
  source: "manual" | "ai";
  feedbackId?: string;
}): Promise<{ error: string } | undefined> {
  const admin = await requireAdmin();
  const lesson = await getLessonForAdmin(input.slug);
  if (!lesson) return { error: "Lesson not found." };

  // Same checks as AI lessons (lengths, 3-5 sections, real meme templates...).
  const templates = Object.values(await getMemeTemplatesForLessons());
  const checked = repairAndCheck(input.content, templates, input.slug);
  if (!checked.success) return { error: `Please fix: ${checked.error}` };

  // Who wrote this version? Regenerated -> the AI. Hand-edited -> keep the
  // original author, except a demo placeholder, which is now "admin".
  const generatedBy =
    input.source === "ai" && aiWriterEnabled
      ? lessonWriter.name
      : lesson.generatedBy === "demo"
        ? "admin"
        : lesson.generatedBy;

  await publishLessonContent(input.slug, checked.data, generatedBy, admin.id);

  // Publishing from a feedback report? Mark that report as approved.
  if (input.feedbackId && /^[0-9a-f-]{36}$/i.test(input.feedbackId)) {
    await db
      .update(feedback)
      .set({ status: "approved", adminNote: `Fixed in version ${lesson.version + 1}.` })
      .where(and(eq(feedback.id, input.feedbackId), eq(feedback.lessonSlug, input.slug)));
  }

  refreshLessonCaches(input.slug);
  redirect(`/admin/lessons/${input.slug}/history?published=1`);
}

// Roll back: make an old version current again (the current one is kept too).
export async function restoreLessonVersion(formData: FormData) {
  const admin = await requireAdmin();
  const slug = String(formData.get("slug") ?? "");
  const version = await getVersion(slug, String(formData.get("versionId") ?? ""));
  if (!version) redirect(`/admin/lessons/${slug}/history`);

  await publishLessonContent(slug, version.content, version.generatedBy, admin.id);
  refreshLessonCaches(slug);
  redirect(`/admin/lessons/${slug}/history?restored=${version.version}`);
}

// Hide a lesson (it disappears from the site) or publish it again.
export async function setLessonStatus(formData: FormData) {
  await requireAdmin();
  const slug = String(formData.get("slug") ?? "");
  const status = formData.get("status") === "hidden" ? "hidden" : "published";
  // Keep updated_at: hiding isn't a content change ("Last updated" on the page).
  await db.update(lessons).set({ status, updatedAt: sql`${lessons.updatedAt}` }).where(eq(lessons.slug, slug));
  refreshLessonCaches(slug);
  refresh();
}
