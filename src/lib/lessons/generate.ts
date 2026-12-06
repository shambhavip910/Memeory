import "server-only";
import { and, count, eq, gte, ne, sql } from "drizzle-orm";
import { db } from "@/db";
import { lessons, user } from "@/db/schema";
import type { MemeTemplate } from "@/db/schema";
import { type LessonContent, lessonContentSchema, toSlug } from "@/lib/lessons/content";
import { fixLessonMeme } from "@/lib/lessons/memes-for-lessons";
import { aiWriterEnabled, lessonWriter, LessonWriterError } from "@/lib/lessons/writers";
import { getActiveMemeTemplates } from "@/lib/memes";

// GENERATING A LESSON, step by step. Called by the Server Action in
// src/app/learn/actions.ts (which checks the user is logged in first).
//
//   1. topic -> slug ("React Hooks" -> "react-hooks")
//   2. already have it? Just send the visitor there (each topic is written once)
//   3. limits: 10 new topics per user per day, and a cap for the whole site
//   4. the writer (demo or Claude) writes it
//   5. check + repair it (memes must exist, lengths must fit)
//   6. save it

export const USER_DAILY_LIMIT = 10;
// A safety net for your bill: at most this many new lessons per day, site-wide.
const SITE_DAILY_LIMIT = Number(process.env.MAX_NEW_LESSONS_PER_DAY) || 100;

export type GenerateResult =
  | { kind: "lesson"; slug: string } // written now, or already existed
  | { kind: "not_tech"; message: string };

export async function generateLesson(rawTopic: string, userId: string): Promise<GenerateResult> {
  // 1. Clean up what was typed.
  const topic = rawTopic.trim().replace(/\s+/g, " ").slice(0, 80);
  const slug = toSlug(topic);
  if (!slug) throw new LessonWriterError("Type a tech topic first, like “Docker” or “React hooks”.");

  // 2. Each topic is generated once. Exception: a placeholder demo lesson may
  //    be replaced by a real one once the Claude writer is switched on.
  const [existing] = await db
    .select({ generatedBy: lessons.generatedBy })
    .from(lessons)
    .where(eq(lessons.slug, slug));
  const canReplace = existing?.generatedBy === "demo" && aiWriterEnabled;
  if (existing && !canReplace) return { kind: "lesson", slug };

  // 3a. Site-wide cap (counts lessons written by a writer today, not starters).
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const [{ total }] = await db
    .select({ total: count() })
    .from(lessons)
    .where(and(ne(lessons.generatedBy, "starter"), gte(lessons.updatedAt, startOfToday)));
  if (total >= SITE_DAILY_LIMIT) {
    throw new LessonWriterError("Memeory has written all the lessons it can for today. Try again tomorrow!");
  }

  // 3b. Per-user limit, in ONE SQL statement so two quick clicks can't both
  //     sneak past it: "add 1, but only if you're under the limit today".
  //     A new day starts the count again at 1.
  const counted = await db
    .update(user)
    .set({
      generationsToday: sql`case when ${user.generationsDate} = current_date then ${user.generationsToday} + 1 else 1 end`,
      generationsDate: sql`current_date`,
    })
    .where(
      and(
        eq(user.id, userId),
        sql`(${user.generationsDate} is distinct from current_date or ${user.generationsToday} < ${USER_DAILY_LIMIT})`,
      ),
    )
    .returning({ id: user.id });
  if (counted.length === 0) {
    throw new LessonWriterError(
      `You've reached today's limit of ${USER_DAILY_LIMIT} new topics. Existing lessons are still free to read!`,
    );
  }

  try {
    // 4. Write it.
    const templates = await getActiveMemeTemplates();
    if (templates.length === 0) {
      throw new LessonWriterError("The meme library is empty. An admin needs to add memes first.");
    }
    const result = await lessonWriter.write({ topic, templates });
    if (result.kind === "not_tech") return result; // counts toward the limit (the AI was still asked)

    // 5. Repair the memes, then check every rule (lengths, counts, ...).
    const checked = repairAndCheck(result.lesson, templates, slug);
    if (!checked.success) {
      console.error(`[lesson] "${topic}" failed checks:`, checked.error);
      throw new LessonWriterError("The lesson came out wrong. Please try again.");
    }

    // 6. Save it. If the row already exists, only a demo lesson is replaced
    //    (the `where`), so a real lesson can never be overwritten by accident.
    const values = { ...checked.data, generatedBy: result.writer };
    await db
      .insert(lessons)
      .values({ slug, ...values, createdBy: userId })
      .onConflictDoUpdate({
        target: lessons.slug,
        set: { ...values, version: sql`${lessons.version} + 1` },
        where: eq(lessons.generatedBy, "demo"),
      });

    return { kind: "lesson", slug };
  } catch (error) {
    // Something failed before a lesson was saved: give the user their try back.
    await db
      .update(user)
      .set({ generationsToday: sql`greatest(${user.generationsToday} - 1, 0)` })
      .where(eq(user.id, userId));
    throw error;
  }
}

// Shared by generating, regenerating and admin edits: fix meme picks
// (unknown template -> another one, captions into the right slots), drop
// self-links, then check every rule in lessonContentSchema.
export function repairAndCheck(lesson: LessonContent, templates: MemeTemplate[], slug: string) {
  const usedIds = new Set<string>();
  const draft = {
    ...lesson,
    sections: lesson.sections.map((section) => ({
      ...section,
      meme: fixLessonMeme(section.meme, templates, usedIds),
    })),
    relatedSlugs: lesson.relatedSlugs.filter((related) => related !== slug),
  };
  const checked = lessonContentSchema.safeParse(draft);
  return checked.success
    ? ({ success: true, data: checked.data } as const)
    : ({ success: false, error: checked.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`).join("; ") } as const);
}
