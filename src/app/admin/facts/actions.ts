"use server";

import { eq } from "drizzle-orm";
import { refresh, updateTag } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { facts, lessons } from "@/db/schema";
import { draftFactsWithClaude } from "@/lib/facts-ai";
import { FACTS_TAG } from "@/lib/facts";
import { fixLessonMeme } from "@/lib/lessons/memes-for-lessons";
import { aiWriterEnabled, LessonWriterError } from "@/lib/lessons/writers";
import { getActiveMemeTemplates } from "@/lib/memes";
import { requireAdmin } from "@/lib/session";

export type FactFormState = { error?: string; success?: string };

const factSchema = z.object({
  text: z.string().trim().min(10, "Write the fact (at least 10 characters).").max(300, "Keep it under 300 characters."),
  templateId: z.string().min(1),
  captions: z.record(z.string(), z.string().max(120)),
  relatedSlug: z.string().max(60),
});

// Admin writes a fact by hand: it's live (approved) straight away.
export async function createFact(_prev: FactFormState, formData: FormData): Promise<FactFormState> {
  await requireAdmin();
  let captions: unknown;
  try {
    captions = JSON.parse(String(formData.get("captions") ?? "{}"));
  } catch {
    return { error: "Captions couldn't be read." };
  }
  const parsed = factSchema.safeParse({
    text: formData.get("text"),
    templateId: formData.get("templateId"),
    captions,
    relatedSlug: formData.get("relatedSlug") ?? "",
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const templates = await getActiveMemeTemplates();
  const meme = fixLessonMeme({ templateId: parsed.data.templateId, captions: parsed.data.captions, alt: "" }, templates, new Set());
  await db.insert(facts).values({
    text: parsed.data.text,
    templateId: meme.templateId,
    captions: meme.captions,
    relatedSlug: parsed.data.relatedSlug || null,
    status: "approved",
  });
  updateTag(FACTS_TAG);
  return { success: "Fact added and live." };
}

export async function setFactStatus(formData: FormData) {
  await requireAdmin();
  const status = formData.get("status") === "approved" ? "approved" : "draft";
  const id = String(formData.get("id") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(id)) return;
  await db.update(facts).set({ status }).where(eq(facts.id, id));
  updateTag(FACTS_TAG); // the toast reads approved facts from the cache
  refresh();
}

export async function deleteFact(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(id)) return;
  await db.delete(facts).where(eq(facts.id, id));
  updateTag(FACTS_TAG);
  refresh();
}

// "Draft 5 facts with AI": saved as drafts, NOT live until approved.
export async function draftFacts(): Promise<FactFormState> {
  await requireAdmin();
  if (!aiWriterEnabled) return { error: "Needs the AI writer: set LESSON_WRITER=claude." };

  try {
    const [templates, lessonRows, existing] = await Promise.all([
      getActiveMemeTemplates(),
      db.select({ slug: lessons.slug, title: lessons.title }).from(lessons).where(eq(lessons.status, "published")),
      db.select({ text: facts.text }).from(facts),
    ]);
    const drafted = await draftFactsWithClaude(templates, lessonRows, existing.map((row) => row.text));
    const usable = drafted.filter((fact) => fact.text.length >= 10);
    if (usable.length === 0) return { error: "The AI didn't return usable facts. Try again." };

    await db.insert(facts).values(
      usable.map((fact) => {
        const meme = fixLessonMeme({ templateId: fact.templateId, captions: fact.captions, alt: "" }, templates, new Set());
        return { text: fact.text, templateId: meme.templateId, captions: meme.captions, relatedSlug: fact.relatedSlug, status: "draft" as const };
      }),
    );
    refresh();
    return { success: `${usable.length} draft facts added. Review them below.` };
  } catch (error) {
    if (error instanceof LessonWriterError) return { error: error.message };
    console.error("[facts] drafting failed:", error);
    return { error: "Drafting failed. Please try again." };
  }
}
