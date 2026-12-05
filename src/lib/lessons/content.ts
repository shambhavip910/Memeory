import { z } from "zod";

// THE SHAPE OF A LESSON, shared by the AI writer, the demo writer, the seed
// script's data and the lesson page. No "server-only": nothing secret here.

export const LESSON_CATEGORIES = [
  "Web",
  "Backend",
  "Databases",
  "DevOps & Cloud",
  "AI/ML",
  "Security",
  "Networking",
  "Git & Tools",
] as const;

export type LessonCategory = (typeof LESSON_CATEGORIES)[number];

// "React Hooks" -> "react-hooks", "How DNS works?" -> "how-dns-works".
// The slug is the lesson's id and URL, so "React hooks" and "react-hooks"
// always end up as the same lesson (no duplicates).
export function toSlug(topic: string) {
  return topic
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "") // é -> e
    .replace(/\+\+/g, "pp") // c++ -> cpp
    .replace(/#/g, "sharp") // c# -> csharp
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/g, "");
}

// "react-hooks" -> "react hooks" (to show a topic that has no lesson yet)
export function slugToTopic(slug: string) {
  return slug.replace(/-/g, " ");
}

export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

// The rules every saved lesson must follow. The AI's answer and the starter
// lessons are both checked against this before they reach the database.
const text = (max: number) => z.string().trim().min(1).max(max);

export const lessonMemeSchema = z.object({
  templateId: text(60),
  captions: z.record(z.string(), z.string().trim().max(120)),
  alt: text(400),
});

export const lessonContentSchema = z.object({
  title: text(80),
  category: z.enum(LESSON_CATEGORIES),
  tldr: text(300),
  eli5: text(900),
  sections: z
    .array(z.object({ heading: text(100), body: text(1200), meme: lessonMemeSchema }))
    .min(3)
    .max(5),
  example: text(1200),
  keyTerms: z.array(z.object({ term: text(60), meaning: text(250) })).min(2).max(6),
  takeaways: z.array(text(250)).length(3),
  relatedSlugs: z.array(z.string().regex(SLUG_PATTERN)).max(6),
});

export type LessonContent = z.infer<typeof lessonContentSchema>;

// About 200 words per minute, rounded, at least 1.
export function readingMinutes(lesson: Pick<LessonContent, "tldr" | "eli5" | "sections" | "example" | "keyTerms" | "takeaways">) {
  const allText = [
    lesson.tldr,
    lesson.eli5,
    ...lesson.sections.map((s) => `${s.heading} ${s.body}`),
    lesson.example,
    ...lesson.keyTerms.map((k) => `${k.term} ${k.meaning}`),
    ...lesson.takeaways,
  ].join(" ");
  return Math.max(1, Math.round(allText.split(/\s+/).length / 200));
}
