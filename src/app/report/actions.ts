"use server";

import { and, count, eq, gte } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { feedback } from "@/db/schema";
import { FEEDBACK_CATEGORIES } from "@/lib/feedback-labels";
import { getLesson } from "@/lib/lessons/queries";
import { getCurrentUser } from "@/lib/session";

// SERVER ACTION: save a "Report / suggest" as pending, for an admin to review.

export type ReportState = { error?: string; done?: boolean };

const DAILY_LIMIT = 20; // reports per user per day, against spam

const reportSchema = z.object({
  lesson: z.string().max(60),
  section: z.coerce.number().int().min(0).optional(),
  category: z.enum(FEEDBACK_CATEGORIES, { error: "Pick what kind of problem it is." }),
  message: z
    .string()
    .trim()
    .min(5, "Tell us a bit more (at least 5 characters).")
    .max(1000, "Please keep it under 1000 characters."),
});

export async function sendReport(_prev: ReportState, formData: FormData): Promise<ReportState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Log in to send feedback." };

  const parsed = reportSchema.safeParse({
    lesson: formData.get("lesson"),
    section: formData.get("section") || undefined,
    category: formData.get("category") ?? undefined,
    message: formData.get("message"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { lesson: slug, section, category, message } = parsed.data;

  const lesson = await getLesson(slug);
  if (!lesson || (section !== undefined && !lesson.sections[section])) {
    return { error: "That lesson or meme doesn't exist anymore." };
  }

  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const [{ total }] = await db
    .select({ total: count() })
    .from(feedback)
    .where(and(eq(feedback.userId, user.id), gte(feedback.createdAt, since)));
  if (total >= DAILY_LIMIT) return { error: "That's a lot of feedback for one day! Please try again tomorrow." };

  await db.insert(feedback).values({
    userId: user.id,
    targetType: section === undefined ? "lesson" : "meme",
    lessonSlug: slug,
    sectionIndex: section ?? null,
    category,
    message,
  });
  return { done: true };
}
