import { and, desc, eq, type SQL } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Meme } from "@/components/meme";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { db } from "@/db";
import { feedback, lessons, user } from "@/db/schema";
import { FEEDBACK_LABELS } from "@/lib/feedback-labels";
import { SLUG_PATTERN } from "@/lib/lessons/content";
import { getMemeTemplatesForLessons } from "@/lib/memes";
import { requireAdmin } from "@/lib/session";
import { cn } from "@/lib/utils";
import { reviewFeedback } from "./actions";

export const metadata: Metadata = { title: "Feedback · Admin" };

const STATUSES = ["pending", "approved", "rejected"] as const;

// /admin/feedback?status=pending (default) | approved | rejected
// &lesson=docker narrows it to one lesson.
export default function FeedbackPage({ searchParams }: PageProps<"/admin/feedback">) {
  return (
    <div className="space-y-6">
      <h1 className="text-4xl font-extrabold">Feedback</h1>
      <Suspense fallback={<p className="text-muted-foreground">Loading…</p>}>
        <FeedbackQueue searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function FeedbackQueue({ searchParams }: Pick<PageProps<"/admin/feedback">, "searchParams">) {
  await requireAdmin();
  const params = await searchParams;
  const status = STATUSES.find((s) => s === params.status) ?? "pending";
  const lessonFilter = typeof params.lesson === "string" && SLUG_PATTERN.test(params.lesson) ? params.lesson : null;

  const filters: SQL[] = [eq(feedback.status, status)];
  if (lessonFilter) filters.push(eq(feedback.lessonSlug, lessonFilter));

  const [items, templates] = await Promise.all([
    db
      .select({ item: feedback, lessonTitle: lessons.title, sections: lessons.sections, reporter: user.name })
      .from(feedback)
      .innerJoin(lessons, eq(lessons.slug, feedback.lessonSlug))
      .leftJoin(user, eq(user.id, feedback.userId))
      .where(and(...filters))
      .orderBy(desc(feedback.createdAt))
      .limit(100),
    getMemeTemplatesForLessons(),
  ]);

  return (
    <>
      <nav aria-label="Feedback status" className="flex flex-wrap gap-2">
        {STATUSES.map((s) => (
          <Link
            key={s}
            href={`/admin/feedback?status=${s}${lessonFilter ? `&lesson=${lessonFilter}` : ""}`}
            aria-current={s === status ? "page" : undefined}
            className={cn("rounded-xl px-4 py-2 text-sm font-medium capitalize", s === status ? "bg-primary-strong text-primary-foreground" : "liquid-glass")}
          >
            {s}
          </Link>
        ))}
        {lessonFilter && (
          <Link href={`/admin/feedback?status=${status}`} className="px-2 py-2 text-sm font-medium text-primary hover:underline">
            Showing “{lessonFilter}” only · show all
          </Link>
        )}
      </nav>

      {items.length === 0 && <p className="py-8 text-center text-lg text-muted-foreground">Nothing {status} here. 🎉</p>}

      <ul className="space-y-4">
        {items.map(({ item, lessonTitle, sections, reporter }) => {
          const meme = item.sectionIndex !== null ? sections[item.sectionIndex]?.meme : undefined;
          const template = meme ? templates[meme.templateId] : undefined;
          return (
            <li key={item.id} className="liquid-glass grid gap-4 rounded-3xl p-5 md:grid-cols-[1fr_16rem]">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="secondary">{FEEDBACK_LABELS[item.category]}</Badge>
                  <Badge variant="outline">{item.targetType === "meme" ? `Meme, section ${(item.sectionIndex ?? 0) + 1}` : "Whole lesson"}</Badge>
                  <span className="text-sm text-muted-foreground">
                    {reporter ?? "Deleted user"} · {item.createdAt.toLocaleString("en-GB")}
                  </span>
                </div>
                <p>
                  <Link href={`/learn/${item.lessonSlug}`} className="font-semibold hover:text-primary">
                    {lessonTitle}
                  </Link>
                </p>
                <p className="rounded-xl bg-muted px-4 py-3 whitespace-pre-wrap">{item.message}</p>

                <form action={reviewFeedback} className="space-y-2">
                  <input type="hidden" name="id" value={item.id} />
                  <Textarea
                    name="adminNote"
                    aria-label="Admin note"
                    defaultValue={item.adminNote ?? ""}
                    placeholder="Admin note (optional)"
                    rows={2}
                    maxLength={1000}
                    className="rounded-xl"
                  />
                  <div className="flex flex-wrap gap-2">
                    {/* Two submit buttons, one form: the clicked button's
                        name/value ("status") is sent with the form. */}
                    <button type="submit" name="status" value="approved" className="rounded-lg bg-primary-strong px-3 py-1.5 text-sm font-medium text-primary-foreground">
                      Approve
                    </button>
                    <button type="submit" name="status" value="rejected" className="rounded-lg border px-3 py-1.5 text-sm font-medium hover:bg-muted">
                      Reject
                    </button>
                    {status !== "pending" && (
                      <button type="submit" name="status" value="pending" className="rounded-lg px-3 py-1.5 text-sm font-medium hover:bg-muted">
                        Back to pending
                      </button>
                    )}
                    <Link
                      href={`/admin/lessons/${item.lessonSlug}/edit?feedback=${item.id}`}
                      className="rounded-lg px-3 py-1.5 text-sm font-medium text-primary hover:bg-muted"
                    >
                      ✏️ Fix this lesson
                    </Link>
                  </div>
                </form>
              </div>
              {meme && template && <Meme template={template} captions={meme.captions} alt={meme.alt} />}
            </li>
          );
        })}
      </ul>
    </>
  );
}
