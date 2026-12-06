import Link from "next/link";
import { Meme } from "@/components/meme";
import type { MemeTemplate } from "@/db/schema";
import type { LessonCard as LessonCardData } from "@/lib/lessons/queries";

// A clickable card for one lesson: its first meme as a thumbnail, the
// category, title and TL;DR. Used on the home and browse pages.
// Server Component (no "use client"): it's plain HTML, no JavaScript.
export function LessonCard({
  lesson,
  templates,
}: {
  lesson: LessonCardData;
  templates: Record<string, MemeTemplate>;
}) {
  const meme = lesson.firstMeme;
  const template = meme ? templates[meme.templateId] : undefined;

  return (
    <Link
      href={`/learn/${lesson.slug}`}
      className="liquid-glass group flex h-full flex-col overflow-hidden rounded-3xl transition-transform hover:-translate-y-1"
    >
      {meme && template && (
        // The link's text (title + TL;DR) already says where it goes, so the
        // thumbnail is decoration here, hidden from screen readers.
        <div aria-hidden="true">
          <Meme template={template} captions={meme.captions} alt="" className="rounded-none" />
        </div>
      )}
      <div className="flex flex-1 flex-col p-5">
        <p className="text-sm font-medium text-primary">
          {lesson.category}
          {lesson.generatedBy === "demo" && <span className="text-muted-foreground"> · demo</span>}
        </p>
        <h3 className="mt-1 text-xl font-bold group-hover:text-primary">{lesson.title}</h3>
        <p className="mt-2 line-clamp-2 text-muted-foreground">{lesson.tldr}</p>
      </div>
    </Link>
  );
}

// A responsive grid of cards.
export function LessonGrid({
  lessons,
  templates,
}: {
  lessons: LessonCardData[];
  templates: Record<string, MemeTemplate>;
}) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {lessons.map((lesson) => (
        <li key={lesson.slug}>
          <LessonCard lesson={lesson} templates={templates} />
        </li>
      ))}
    </ul>
  );
}
