import Link from "next/link";
import { CATEGORY_INFO, categorySlug, LESSON_CATEGORIES } from "@/lib/lessons/content";
import { getCategoryCounts } from "@/lib/lessons/queries";

// The 8 categories as cards, with how many lessons each has.
// An async SERVER COMPONENT: it awaits its own data. getCategoryCounts() is
// cached ("use cache"), so this can be part of a pre-built page.
export async function CategoryGrid() {
  const counts = await getCategoryCounts();

  return (
    <ul className="grid grid-cols-2 gap-3 md:grid-cols-4">
      {LESSON_CATEGORIES.map((category) => {
        const total = counts[category] ?? 0;
        return (
          <li key={category}>
            <Link
              href={`/browse/${categorySlug(category)}`}
              className="liquid-glass flex h-full flex-col rounded-2xl p-4 transition-transform hover:-translate-y-1"
            >
              <span aria-hidden="true" className="text-3xl">
                {CATEGORY_INFO[category].emoji}
              </span>
              <span className="mt-2 font-heading text-lg font-bold">{category}</span>
              <span className="text-sm text-muted-foreground">
                {total === 1 ? "1 lesson" : `${total} lessons`}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
