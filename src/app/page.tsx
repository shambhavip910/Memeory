import Link from "next/link";
import { CategoryGrid } from "@/components/category-grid";
import { FollowText } from "@/components/effects/follow-text";
import { LessonGrid } from "@/components/lesson-card";
import { SearchBox } from "@/components/search-box";
import { getPopularLessons, getRecentLessons } from "@/lib/lessons/queries";
import { getMemeTemplatesForLessons } from "@/lib/memes";

// THE HOME PAGE ("/"). A SERVER COMPONENT, and every piece of data on it is
// cached ("use cache" in src/lib/lessons/queries.ts). So Next.js can build
// this page ahead of time and send it instantly; it's refreshed whenever a
// new lesson is saved (updateTag("lessons")).
//
// Only the search box is a Client Component (it reacts to typing).

const tryTopics = [
  { slug: "docker", label: "Docker" },
  { slug: "jwt", label: "JWT" },
  { slug: "react-hooks", label: "React hooks" },
  { slug: "how-dns-works", label: "DNS" },
];

export default function HomePage() {
  return (
    <div className="space-y-16">
      <FollowText
        text="learn it. meme it. remember it."
        className="liquid-glass rounded-3xl px-6 py-14 sm:px-12 sm:py-20"
      >
        <h1 className="max-w-2xl text-4xl font-extrabold sm:text-6xl">
          Tech topics, explained with <span className="text-primary">memes</span>.
        </h1>
        <p className="mt-4 max-w-xl text-lg text-muted-foreground">
          Bite-sized lessons in simple words, where every idea comes with a meme so it actually
          sticks. Can&apos;t find a topic? Cook a fresh lesson in one click.
        </p>
        <SearchBox className="mt-8 max-w-2xl" />
        <p className="mt-4 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          Try:
          {tryTopics.map((topic) => (
            <Link
              key={topic.slug}
              href={`/learn/${topic.slug}`}
              className="rounded-full border bg-background/60 px-3 py-1 font-medium text-foreground hover:border-primary hover:text-primary"
            >
              {topic.label}
            </Link>
          ))}
        </p>
      </FollowText>

      <section aria-labelledby="categories-heading">
        <SectionHeading id="categories-heading" title="Browse by category" href="/browse" linkText="See all lessons" />
        <CategoryGrid />
      </section>

      <LessonSection id="popular-heading" title="🔥 Popular topics" load={getPopularLessons} />
      <LessonSection id="recent-heading" title="🆕 Recently added" load={getRecentLessons} />
    </div>
  );
}

function SectionHeading({ id, title, href, linkText }: { id: string; title: string; href?: string; linkText?: string }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-2">
      <h2 id={id} className="text-3xl font-bold">
        {title}
      </h2>
      {href && (
        <Link href={href} className="font-medium text-primary hover:underline">
          {linkText} →
        </Link>
      )}
    </div>
  );
}

// One list of lesson cards. `load` is the cached query to run.
async function LessonSection({
  id,
  title,
  load,
}: {
  id: string;
  title: string;
  load: (limit?: number) => ReturnType<typeof getRecentLessons>;
}) {
  const [lessons, templates] = await Promise.all([load(6), getMemeTemplatesForLessons()]);
  if (lessons.length === 0) return null;

  return (
    <section aria-labelledby={id}>
      <SectionHeading id={id} title={title} />
      <LessonGrid lessons={lessons} templates={templates} />
    </section>
  );
}
