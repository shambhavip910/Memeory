import type { MetadataRoute } from "next";
import { categorySlug, LESSON_CATEGORIES } from "@/lib/lessons/content";
import { getLessonsForSitemap } from "@/lib/lessons/queries";
import { SITE_URL } from "@/lib/site";

// SITEMAP: a special file. Next.js serves what this returns as /sitemap.xml,
// a list of public pages that helps search engines find every lesson.
// The lesson list is cached ("use cache" in getLessonsForSitemap) and
// refreshed when lessons change (updateTag("lessons")).
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const lessons = await getLessonsForSitemap();
  return [
    { url: SITE_URL, changeFrequency: "daily", priority: 1 },
    { url: `${SITE_URL}/browse`, changeFrequency: "daily", priority: 0.8 },
    ...LESSON_CATEGORIES.map((category) => ({
      url: `${SITE_URL}/browse/${categorySlug(category)}`,
      changeFrequency: "daily" as const,
      priority: 0.6,
    })),
    ...lessons.map((lesson) => ({
      url: `${SITE_URL}/learn/${lesson.slug}`,
      lastModified: lesson.updatedAt,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
  ];
}
