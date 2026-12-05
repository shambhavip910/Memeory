"use server";

// SERVER ACTION: "use server" at the top makes every exported function here
// callable from a form in the browser, but the code itself only ever runs on
// the server. That's what keeps the AI credentials secret.

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { generateLesson } from "@/lib/lessons/generate";
import { lessonTag, LESSONS_TAG } from "@/lib/lessons/queries";
import { LessonWriterError } from "@/lib/lessons/writers";
import { getCurrentUser } from "@/lib/session";

export type GenerateState = { error?: string; notTech?: string };

export async function generateLessonAction(_prev: GenerateState, formData: FormData): Promise<GenerateState> {
  // Never trust the page: check the login again here, on the server.
  const user = await getCurrentUser();
  if (!user) return { error: "Log in to cook new lessons." };

  const topic = String(formData.get("topic") ?? "");
  let slug: string;
  try {
    const result = await generateLesson(topic, user.id);
    if (result.kind === "not_tech") return { notTech: result.message };
    slug = result.slug;
  } catch (error) {
    if (error instanceof LessonWriterError) return { error: error.message };
    console.error("[lesson] generation failed:", error);
    return { error: "Something went wrong while cooking your lesson. Please try again." };
  }

  // Throw away the cached "no lesson here" page and the cached lesson lists,
  // so the new lesson shows up straight away.
  updateTag(lessonTag(slug));
  updateTag(LESSONS_TAG);
  // redirect() works by throwing, so it lives outside the try/catch above.
  redirect(`/learn/${slug}`);
}
