import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Badge } from "@/components/ui/badge";
import { getAllLessonsForAdmin, getPendingFeedbackCounts } from "@/lib/lessons/admin";
import { requireAdmin } from "@/lib/session";
import { setLessonStatus } from "./actions";

export const metadata: Metadata = { title: "Lessons · Admin" };

export default function AdminLessonsPage() {
  return (
    <div className="space-y-6">
      <h1 className="text-4xl font-extrabold">Lessons</h1>
      <Suspense fallback={<p className="text-muted-foreground">Loading…</p>}>
        <LessonTable />
      </Suspense>
    </div>
  );
}

async function LessonTable() {
  await requireAdmin();
  const [lessons, pending] = await Promise.all([getAllLessonsForAdmin(), getPendingFeedbackCounts()]);

  return (
    <div className="liquid-glass overflow-x-auto rounded-3xl">
      <table className="w-full text-left text-sm">
        <thead className="border-b text-muted-foreground">
          <tr>
            <th className="px-4 py-3 font-medium">Lesson</th>
            <th className="px-4 py-3 font-medium">Status</th>
            <th className="px-4 py-3 font-medium">Version</th>
            <th className="px-4 py-3 font-medium">Views</th>
            <th className="px-4 py-3 font-medium">Feedback</th>
            <th className="px-4 py-3 font-medium">
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {lessons.map((lesson) => (
            <tr key={lesson.slug} className="border-b last:border-0">
              <td className="px-4 py-3">
                <Link href={`/learn/${lesson.slug}`} className="font-semibold hover:text-primary">
                  {lesson.title}
                </Link>
                <span className="block text-xs text-muted-foreground">
                  {lesson.category} · by {lesson.generatedBy}
                </span>
              </td>
              <td className="px-4 py-3">
                <Badge variant={lesson.status === "published" ? "secondary" : "destructive"}>{lesson.status}</Badge>
              </td>
              <td className="px-4 py-3">v{lesson.version}</td>
              <td className="px-4 py-3">{lesson.views}</td>
              <td className="px-4 py-3">
                {pending[lesson.slug] ? (
                  <Link href={`/admin/feedback?lesson=${lesson.slug}`} className="font-medium text-primary hover:underline">
                    {pending[lesson.slug]} pending
                  </Link>
                ) : (
                  <span className="text-muted-foreground">–</span>
                )}
              </td>
              <td className="px-4 py-3">
                <div className="flex flex-wrap justify-end gap-1">
                  <Link href={`/admin/lessons/${lesson.slug}/edit`} className="rounded-lg px-2 py-1 font-medium hover:bg-muted">
                    Edit
                  </Link>
                  <Link href={`/admin/lessons/${lesson.slug}/history`} className="rounded-lg px-2 py-1 font-medium hover:bg-muted">
                    History
                  </Link>
                  <form action={setLessonStatus}>
                    <input type="hidden" name="slug" value={lesson.slug} />
                    <input type="hidden" name="status" value={lesson.status === "published" ? "hidden" : "published"} />
                    <button type="submit" className="rounded-lg px-2 py-1 font-medium hover:bg-muted">
                      {lesson.status === "published" ? "Hide" : "Publish"}
                    </button>
                  </form>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
