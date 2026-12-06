import type { Metadata } from "next";
import Link from "next/link";
import { CategoryGrid } from "@/components/category-grid";
import { LessonGrid } from "@/components/lesson-card";
import { SearchBox } from "@/components/search-box";
import { CATEGORY_INFO, categorySlug, LESSON_CATEGORIES, type LessonCategory } from "@/lib/lessons/content";
import { getLessonsByCategory } from "@/lib/lessons/queries";
import { getMemeTemplatesForLessons } from "@/lib/memes";

export const metadata: Metadata = {
  title: "Browse lessons",
  description: "Every Memeory lesson, by category: web, backend, databases, DevOps, AI, security, networking and tools.",
};

// /browse: every category with a few of its lessons. All data is cached,
// so the page is pre-built like the home page.
export default function BrowsePage() {
  return (
    <div className="space-y-12">
      <header className="space-y-4">
        <h1 className="text-4xl font-extrabold sm:text-5xl">Browse lessons</h1>
        <p className="text-lg text-muted-foreground">Pick a category, or search for anything.</p>
        <SearchBox className="max-w-2xl" />
      </header>

      <CategoryGrid />

      {LESSON_CATEGORIES.map((category) => (
        <CategoryPreview key={category} category={category} />
      ))}
    </div>
  );
}

// Up to 3 lessons of one category, with a link to the rest.
async function CategoryPreview({ category }: { category: LessonCategory }) {
  const [lessons, templates] = await Promise.all([getLessonsByCategory(category), getMemeTemplatesForLessons()]);
  if (lessons.length === 0) return null;
  const headingId = `category-${categorySlug(category)}`;

  return (
    <section aria-labelledby={headingId}>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
        <h2 id={headingId} className="text-2xl font-bold">
          <span aria-hidden="true">{CATEGORY_INFO[category].emoji}</span> {category}
        </h2>
        {lessons.length > 3 && (
          <Link href={`/browse/${categorySlug(category)}`} className="font-medium text-primary hover:underline">
            All {lessons.length} lessons →
          </Link>
        )}
      </div>
      <LessonGrid lessons={lessons.slice(0, 3)} templates={templates} />
    </section>
  );
}
