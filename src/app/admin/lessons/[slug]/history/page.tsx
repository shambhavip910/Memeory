import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ConfirmButton } from "@/components/confirm-button";
import { LessonPreview } from "@/components/lesson-preview";
import { getLessonForAdmin, getLessonVersions } from "@/lib/lessons/admin";
import { getMemeTemplatesForLessons } from "@/lib/memes";
import { requireAdmin } from "@/lib/session";
import { restoreLessonVersion } from "../../actions";

export const metadata: Metadata = { title: "Lesson history · Admin" };

// Every previous version of a lesson, newest first, with "Restore".
export default function HistoryPage({ params, searchParams }: PageProps<"/admin/lessons/[slug]/history">) {
  return (
    <Suspense fallback={<p className="text-muted-foreground">Loading history…</p>}>
      <History params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function History({ params, searchParams }: PageProps<"/admin/lessons/[slug]/history">) {
  await requireAdmin();
  const { slug } = await params;
  const query = await searchParams;
  const [lesson, versions, templates] = await Promise.all([
    getLessonForAdmin(slug),
    getLessonVersions(slug),
    getMemeTemplatesForLessons(),
  ]);
  if (!lesson) notFound();

  const message = query.published
    ? `Published! The lesson is now version ${lesson.version}.`
    : query.restored
      ? `Version ${query.restored} restored (as version ${lesson.version}).`
      : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-4xl font-extrabold">History: {lesson.title}</h1>
        <div className="flex gap-3 text-sm font-medium">
          <Link href={`/learn/${slug}`} className="text-primary hover:underline">
            View lesson
          </Link>
          <Link href={`/admin/lessons/${slug}/edit`} className="text-primary hover:underline">
            Edit
          </Link>
        </div>
      </div>
      {message && (
        <p role="status" className="rounded-xl bg-primary/10 px-4 py-3 text-sm font-medium text-primary">
          {message}
        </p>
      )}

      <ol className="space-y-3">
        <li className="liquid-glass rounded-2xl p-4">
          <strong>Version {lesson.version} (current)</strong>
          <span className="text-sm text-muted-foreground"> · by {lesson.generatedBy}</span>
        </li>
        {versions.map((version) => (
          <li key={version.id} className="liquid-glass space-y-3 rounded-2xl p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p>
                <strong>Version {version.version}</strong>
                <span className="text-sm text-muted-foreground">
                  {" "}
                  · by {version.generatedBy} · replaced {version.replacedAt.toLocaleString("en-GB")}
                  {version.replacedBy ? ` by ${version.replacedBy}` : ""}
                </span>
              </p>
              <form action={restoreLessonVersion}>
                <input type="hidden" name="slug" value={slug} />
                <input type="hidden" name="versionId" value={version.id} />
                <ConfirmButton
                  message={`Restore version ${version.version}? The current version is kept in history.`}
                  className="rounded-lg border px-3 py-1.5 text-sm font-medium hover:bg-muted"
                >
                  Restore
                </ConfirmButton>
              </form>
            </div>
            {/* <details>: a built-in HTML show/hide, no JavaScript needed. */}
            <details>
              <summary className="cursor-pointer text-sm font-medium text-primary">Preview this version</summary>
              <div className="mt-4">
                <LessonPreview content={version.content} templates={templates} />
              </div>
            </details>
          </li>
        ))}
      </ol>
      {versions.length === 0 && <p className="text-muted-foreground">No earlier versions yet: this lesson was never edited.</p>}
    </div>
  );
}
