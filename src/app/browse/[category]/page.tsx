import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LessonGrid } from "@/components/lesson-card";
import { Meme } from "@/components/meme";
import { SearchBox } from "@/components/search-box";
import { CATEGORY_INFO, categoryFromSlug, categorySlug, LESSON_CATEGORIES } from "@/lib/lessons/content";
import { getLessonsByCategory } from "@/lib/lessons/queries";
import { getMemeTemplatesForLessons } from "@/lib/memes";

// /browse/databases, /browse/devops-cloud, ...
//
// generateStaticParams: there are exactly 8 categories, known in advance.
// Listing them tells Next.js to build all 8 pages ahead of time (at
// `npm run build`), so they load instantly. Because the params are known at
// build time, the page can simply await them (no <Suspense> needed).
export function generateStaticParams() {
  return LESSON_CATEGORIES.map((category) => ({ category: categorySlug(category) }));
}

export async function generateMetadata({ params }: PageProps<"/browse/[category]">): Promise<Metadata> {
  const category = categoryFromSlug((await params).category);
  if (!category) return {};
  return { title: `${category} lessons`, description: `Memeory lessons about ${CATEGORY_INFO[category].blurb}.` };
}

export default async function CategoryPage({ params }: PageProps<"/browse/[category]">) {
  const category = categoryFromSlug((await params).category);
  if (!category) notFound(); // e.g. /browse/cooking

  const [lessons, templates] = await Promise.all([getLessonsByCategory(category), getMemeTemplatesForLessons()]);
  const shrug = templates["robot-shrug"];

  return (
    <div className="space-y-10">
      <header className="space-y-3">
        <Link href="/browse" className="text-sm font-medium text-primary hover:underline">
          ← All categories
        </Link>
        <h1 className="text-4xl font-extrabold sm:text-5xl">
          <span aria-hidden="true">{CATEGORY_INFO[category].emoji}</span> {category}
        </h1>
        <p className="text-lg text-muted-foreground">{CATEGORY_INFO[category].blurb}</p>
      </header>

      {lessons.length > 0 ? (
        <LessonGrid lessons={lessons} templates={templates} />
      ) : (
        // Empty state: a meme, and the search box to cook the first lesson.
        <div className="mx-auto max-w-md space-y-4 text-center">
          {shrug && (
            <Meme
              template={shrug}
              captions={{ top: `${category} lessons`, bottom: "Not cooked yet" }}
              alt={`A shrugging robot meme saying: ${category} lessons, not cooked yet.`}
            />
          )}
          <p className="text-lg">No lessons here yet. Search a topic below to cook the first one!</p>
        </div>
      )}

      <section aria-labelledby="missing-heading" className="liquid-glass space-y-4 rounded-3xl p-6">
        <h2 id="missing-heading" className="text-xl font-bold">
          Missing a topic?
        </h2>
        <SearchBox />
      </section>
    </div>
  );
}
