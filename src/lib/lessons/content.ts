import { z } from "zod";
import { SLUG_PATTERN, toSlug } from "./slug.ts";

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

// Slug helpers live in their own tiny file (the browser uses them too).
// (".ts" at the end because the seed script runs this file in plain Node.)
export { slugToTopic, SLUG_PATTERN, toSlug } from "./slug.ts";

// Extra info per category for the home and browse pages.
// The URL part is made from the name: "DevOps & Cloud" -> /browse/devops-cloud
export const CATEGORY_INFO: Record<LessonCategory, { emoji: string; blurb: string }> = {
  Web: { emoji: "🌐", blurb: "HTML, CSS, JavaScript, React and friends" },
  Backend: { emoji: "⚙️", blurb: "Servers, APIs, caching, queues" },
  Databases: { emoji: "🗄️", blurb: "SQL, NoSQL, indexes, transactions" },
  "DevOps & Cloud": { emoji: "☁️", blurb: "Docker, Kubernetes, CI/CD, the cloud" },
  "AI/ML": { emoji: "🤖", blurb: "LLMs, machine learning, prompts" },
  Security: { emoji: "🔐", blurb: "Auth, encryption, HTTPS, common attacks" },
  Networking: { emoji: "📡", blurb: "DNS, HTTP, TCP/IP, how the internet works" },
  "Git & Tools": { emoji: "🧰", blurb: "Git, the terminal, editors, package managers" },
};

export function categorySlug(category: LessonCategory) {
  return toSlug(category);
}

// "devops-cloud" -> "DevOps & Cloud", or null if there's no such category.
export function categoryFromSlug(slug: string): LessonCategory | null {
  return LESSON_CATEGORIES.find((category) => categorySlug(category) === slug) ?? null;
}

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
