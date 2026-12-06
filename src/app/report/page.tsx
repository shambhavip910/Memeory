import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Meme } from "@/components/meme";
import { SLUG_PATTERN } from "@/lib/lessons/content";
import { getLesson } from "@/lib/lessons/queries";
import { getMemeTemplatesForLessons } from "@/lib/memes";
import { requireUser } from "@/lib/session";
import { ReportForm } from "./report-form";

export const metadata: Metadata = { title: "Report / suggest", robots: { index: false } };

// /report?lesson=docker             report the whole lesson
// /report?lesson=docker&section=1   report the meme of section 2
export default function ReportPage({ searchParams }: PageProps<"/report">) {
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="text-4xl font-extrabold">Report / suggest</h1>
      <Suspense fallback={<p className="text-muted-foreground">Loading…</p>}>
        <Report searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Report({ searchParams }: Pick<PageProps<"/report">, "searchParams">) {
  const params = await searchParams;
  const slug = typeof params.lesson === "string" ? params.lesson : "";
  const section = typeof params.section === "string" && /^\d+$/.test(params.section) ? Number(params.section) : undefined;
  if (!SLUG_PATTERN.test(slug)) notFound();

  // Must be logged in; afterwards, come straight back to this exact form.
  await requireUser(`/report?lesson=${slug}${section !== undefined ? `&section=${section}` : ""}`);

  const [lesson, templates] = await Promise.all([getLesson(slug), getMemeTemplatesForLessons()]);
  const meme = section !== undefined ? lesson?.sections[section]?.meme : undefined;
  if (!lesson || (section !== undefined && !meme)) notFound();
  const template = meme ? templates[meme.templateId] : undefined;

  return (
    <>
      <p className="text-lg text-muted-foreground">
        About {meme ? "this meme in " : ""}
        <Link href={`/learn/${slug}`} className="font-medium text-primary hover:underline">
          {lesson.title}
        </Link>
      </p>
      {meme && template && (
        <Meme template={template} captions={meme.captions} alt={meme.alt} className="max-w-sm" />
      )}
      <ReportForm slug={slug} section={section} />
    </>
  );
}
