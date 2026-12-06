import { eq } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { db } from "@/db";
import { feedback as feedbackTable } from "@/db/schema";
import { FEEDBACK_LABELS } from "@/lib/feedback-labels";
import { contentOf, getLessonForAdmin } from "@/lib/lessons/admin";
import type { LessonContent } from "@/lib/lessons/content";
import { aiWriterEnabled } from "@/lib/lessons/writers";
import { getActiveMemeTemplates, getMemeTemplatesForLessons } from "@/lib/memes";
import { requireAdmin } from "@/lib/session";
import { LessonEditor } from "./lesson-editor";

export const metadata: Metadata = { title: "Edit lesson · Admin" };

// /admin/lessons/docker/edit             edit by hand / regenerate
// /admin/lessons/docker/edit?feedback=…  same, starting from a user report
export default function EditLessonPage({ params, searchParams }: PageProps<"/admin/lessons/[slug]/edit">) {
  return (
    <Suspense fallback={<p className="text-muted-foreground">Loading editor…</p>}>
      <Editor params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Editor({ params, searchParams }: PageProps<"/admin/lessons/[slug]/edit">) {
  await requireAdmin();
  const { slug } = await params;
  const feedbackId = (await searchParams).feedback;
  const [lesson, pickable, templates] = await Promise.all([
    getLessonForAdmin(slug),
    getActiveMemeTemplates(),
    getMemeTemplatesForLessons(),
  ]);
  if (!lesson) notFound();

  // The report this edit is fixing (if any), shown at the top.
  const [report] =
    typeof feedbackId === "string" && /^[0-9a-f-]{36}$/i.test(feedbackId)
      ? await db.select().from(feedbackTable).where(eq(feedbackTable.id, feedbackId))
      : [];
  const reportText = report
    ? `${FEEDBACK_LABELS[report.category]}${report.sectionIndex !== null ? ` (meme in section ${report.sectionIndex + 1})` : ""}: ${report.message}`
    : "";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-4xl font-extrabold">Edit: {lesson.title}</h1>
          <p className="text-muted-foreground">
            Version {lesson.version} · by {lesson.generatedBy}
          </p>
        </div>
        <div className="flex gap-3 text-sm font-medium">
          <Link href={`/learn/${slug}`} className="text-primary hover:underline">
            View lesson
          </Link>
          <Link href={`/admin/lessons/${slug}/history`} className="text-primary hover:underline">
            History
          </Link>
        </div>
      </div>
      {report && (
        <p className="rounded-2xl border border-primary/40 bg-primary/5 px-4 py-3">
          <strong>Fixing a report:</strong> {reportText}
        </p>
      )}
      <LessonEditor
        slug={slug}
        initial={contentOf(lesson) as LessonContent}
        pickable={pickable}
        templates={templates}
        aiEnabled={aiWriterEnabled}
        feedback={report ? { id: report.id, text: reportText } : undefined}
      />
    </div>
  );
}
