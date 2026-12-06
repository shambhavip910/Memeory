import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { after } from "next/server";
import { Suspense } from "react";
import { Meme } from "@/components/meme";
import { Badge } from "@/components/ui/badge";
import type { Lesson, MemeTemplate } from "@/db/schema";
import { readingMinutes, SLUG_PATTERN, slugToTopic, toSlug } from "@/lib/lessons/content";
import { getLesson, getLessonTitles, incrementViews } from "@/lib/lessons/queries";
import { aiWriterEnabled } from "@/lib/lessons/writers";
import { getMemeTemplatesForLessons } from "@/lib/memes";
import { getCurrentUser } from "@/lib/session";
import { saveLessonToWorkspace } from "@/app/workspace/actions";
import { Button, buttonVariants } from "@/components/ui/button";
import { getSavedSectionIndexes } from "@/lib/workspace";
import { GenerateForm } from "./generate-form";
import { LessonBook } from "./lesson-book";
import { SaveMemeButton } from "./save-meme-button";

// DYNAMIC ROUTE: the folder name [slug] means this one page file serves
// /learn/docker, /learn/jwt, /learn/anything. Next.js passes the part of the
// URL in `params` (a Promise, so it has to be awaited).
//
// With Cache Components, the slug is only known when a request arrives, so
// everything that reads it sits inside <Suspense>. The lesson data itself is
// cached (getLesson uses "use cache"), so pages are still fast.

// METADATA per lesson: the browser tab says "Docker · Memeory".
export async function generateMetadata({ params }: PageProps<"/learn/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const lesson = SLUG_PATTERN.test(slug) ? await getLesson(slug) : null;
  if (!lesson) return { title: titleCase(slugToTopic(slug)) };
  // openGraph here REPLACES the layout's openGraph (it isn't merged), so
  // it repeats the site name. The relative URL works thanks to metadataBase.
  return {
    title: lesson.title,
    description: lesson.tldr,
    alternates: { canonical: `/learn/${slug}` },
    openGraph: { type: "article", siteName: "Memeory", title: lesson.title, description: lesson.tldr, url: `/learn/${slug}` },
  };
}

export default function LessonPage({ params }: PageProps<"/learn/[slug]">) {
  return (
    <Suspense fallback={<LessonSkeleton />}>
      {params.then(({ slug }) => (
        <LessonOrGenerator slug={slug} />
      ))}
    </Suspense>
  );
}

async function LessonOrGenerator({ slug }: { slug: string }) {
  if (!SLUG_PATTERN.test(slug)) notFound(); // e.g. /learn/Hello%20World

  const [lesson, templates] = await Promise.all([getLesson(slug), getMemeTemplatesForLessons()]);
  if (!lesson) return <MissingLesson slug={slug} templates={templates} />;

  // after(): runs once the page has been sent, so counting the view never
  // slows the visitor down.
  after(() => incrementViews(slug));

  return <LessonView lesson={lesson} templates={templates} />;
}

// ---------- A lesson ----------

function LessonView({ lesson, templates }: { lesson: Lesson; templates: Record<string, MemeTemplate> }) {
  const isDemo = lesson.generatedBy === "demo";

  return (
    <article className="space-y-10">
      <header className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="secondary" render={<Link href={`/browse/${toSlug(lesson.category)}`} />}>
            {lesson.category}
          </Badge>
          {isDemo ? <Badge variant="destructive">Demo lesson (placeholder)</Badge> : <Badge>🤖 AI-generated</Badge>}
          <span className="text-sm text-muted-foreground">
            Updated {formatDate(lesson.updatedAt)} · {readingMinutes(lesson)} min read
          </span>
        </div>
        <h1 className="text-4xl font-extrabold sm:text-5xl">{lesson.title}</h1>
        <p className="max-w-3xl text-xl text-muted-foreground">
          <strong className="text-foreground">TL;DR:</strong> {lesson.tldr}
        </p>
        <div className="flex flex-wrap gap-2">
          {/* A form + Server Action: no JavaScript needed. Logged out? The
              action sends you to the login page first. */}
          <form action={saveLessonToWorkspace}>
            <input type="hidden" name="slug" value={lesson.slug} />
            <Button type="submit" className="h-10 rounded-xl px-4">
              📝 Save to workspace
            </Button>
          </form>
          <Link
            href={`/report?lesson=${lesson.slug}`}
            className={buttonVariants({ variant: "outline", className: "h-10 rounded-xl px-4" })}
          >
            🚩 Report / suggest
          </Link>
        </div>
      </header>

      {isDemo && aiWriterEnabled && (
        <section className="liquid-glass space-y-3 rounded-3xl p-6" aria-labelledby="upgrade-heading">
          <h2 id="upgrade-heading" className="text-xl font-bold">
            This is only a placeholder. Want the real lesson?
          </h2>
          <Suspense fallback={null}>
            <GenerateBox slug={lesson.slug} topic={slugToTopic(lesson.slug)} templates={templates} buttonLabel="✍️ Write the real lesson" />
          </Suspense>
        </section>
      )}

      <section className="liquid-glass rounded-3xl p-6 sm:p-8" aria-labelledby="eli5-heading">
        <h2 id="eli5-heading" className="text-2xl font-bold">
          🧸 Explain like I&apos;m 5
        </h2>
        <p className="mt-3 text-lg leading-relaxed">{lesson.eli5}</p>
      </section>

      {/* The sections are rendered here on the server, then handed to the
          LessonBook client component, which only adds the page turning. */}
      <LessonBook>
        {lesson.sections.map((section, index) => {
          const template = templates[section.meme.templateId];
          return (
            <div key={index} className="grid items-center gap-6 md:grid-cols-2">
              <div className="space-y-3">
                <p className="text-sm font-semibold text-primary">Part {index + 1}</p>
                <h2 className="text-2xl font-bold">{section.heading}</h2>
                <p className="text-lg leading-relaxed">{section.body}</p>
              </div>
              {template && (
                <div className="space-y-2">
                  <Meme template={template} captions={section.meme.captions} alt={section.meme.alt} priority={index === 0} />
                  {/* Whether YOU saved this meme depends on who's logged in:
                      request-time data, so it streams in separately. */}
                  <div className="flex flex-wrap justify-end gap-2">
                    <Suspense fallback={<div className="h-7" />}>
                      <SaveMeme slug={lesson.slug} sectionIndex={index} />
                    </Suspense>
                    <Link
                      href={`/report?lesson=${lesson.slug}&section=${index}`}
                      className={buttonVariants({ variant: "ghost", size: "sm" })}
                    >
                      🚩 Report meme
                    </Link>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </LessonBook>

      <section className="liquid-glass rounded-3xl p-6 sm:p-8" aria-labelledby="example-heading">
        <h2 id="example-heading" className="text-2xl font-bold">
          🌍 In the real world
        </h2>
        <p className="mt-3 text-lg leading-relaxed">{lesson.example}</p>
      </section>

      <div className="grid gap-6 md:grid-cols-2">
        <section className="liquid-glass rounded-3xl p-6" aria-labelledby="terms-heading">
          <h2 id="terms-heading" className="text-2xl font-bold">
            📚 Key terms
          </h2>
          <dl className="mt-4 space-y-3">
            {lesson.keyTerms.map((keyTerm) => (
              <div key={keyTerm.term}>
                <dt className="font-semibold">{keyTerm.term}</dt>
                <dd className="text-muted-foreground">{keyTerm.meaning}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="liquid-glass rounded-3xl p-6" aria-labelledby="takeaways-heading">
          <h2 id="takeaways-heading" className="text-2xl font-bold">
            🎯 Remember these 3 things
          </h2>
          <ol className="mt-4 space-y-3">
            {lesson.takeaways.map((takeaway, index) => (
              <li key={index} className="flex gap-3">
                <span className="grid size-7 shrink-0 place-items-center rounded-full bg-primary-strong text-sm font-bold text-primary-foreground">
                  {index + 1}
                </span>
                <span>{takeaway}</span>
              </li>
            ))}
          </ol>
        </section>
      </div>

      <RelatedTopics slugs={lesson.relatedSlugs} />

    </article>
  );
}

async function SaveMeme({ slug, sectionIndex }: { slug: string; sectionIndex: number }) {
  const user = await getCurrentUser();
  const saved = user ? await getSavedSectionIndexes(user.id, slug) : [];
  return (
    <SaveMemeButton slug={slug} sectionIndex={sectionIndex} initialSaved={saved.includes(sectionIndex)} loggedIn={Boolean(user)} />
  );
}

async function RelatedTopics({ slugs }: { slugs: string[] }) {
  if (slugs.length === 0) return null;
  const titles = new Map((await getLessonTitles(slugs)).map((row) => [row.slug, row.title]));

  return (
    <section aria-labelledby="related-heading">
      <h2 id="related-heading" className="text-2xl font-bold">
        🔗 Related topics
      </h2>
      <ul className="mt-4 flex flex-wrap gap-3">
        {slugs.map((slug) => (
          <li key={slug}>
            <Link
              href={`/learn/${slug}`}
              className="liquid-glass inline-block rounded-full px-4 py-2 font-medium hover:text-primary"
            >
              {titles.get(slug) ?? titleCase(slugToTopic(slug))}
              {!titles.has(slug) && <span className="text-muted-foreground"> · not written yet</span>}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

// ---------- No lesson yet ----------

function MissingLesson({ slug, templates }: { slug: string; templates: Record<string, MemeTemplate> }) {
  const topic = slugToTopic(slug);
  const shrug = templates["robot-shrug"];

  return (
    <div className="mx-auto max-w-2xl space-y-6 text-center">
      <h1 className="text-4xl font-extrabold">No lesson on &ldquo;{titleCase(topic)}&rdquo; yet</h1>
      {shrug && (
        <Meme
          template={shrug}
          captions={{ top: `Nobody has learned ${topic}`, bottom: "Yet" }}
          alt={`A shrugging robot meme saying: Nobody has learned ${topic}... yet.`}
          className="mx-auto max-w-md"
          priority
        />
      )}
      <p className="text-lg text-muted-foreground">
        Be the first: cook it now and it&apos;s saved for everyone.
        {!aiWriterEnabled && " (Demo mode is on, so you'll get a placeholder lesson.)"}
      </p>
      {/* Who's logged in is request-time data, so it gets its own <Suspense>. */}
      <Suspense fallback={<p className="text-muted-foreground">Checking your login…</p>}>
        <GenerateBox slug={slug} topic={topic} templates={templates} buttonLabel="🍳 Cook this lesson" />
      </Suspense>
    </div>
  );
}

async function GenerateBox({
  slug,
  topic,
  templates,
  buttonLabel,
}: {
  slug: string;
  topic: string;
  templates: Record<string, MemeTemplate>;
  buttonLabel: string;
}) {
  const user = await getCurrentUser();
  if (!user) {
    return (
      <p>
        <Link href={`/login?next=${encodeURIComponent(`/learn/${slug}`)}`} className="font-medium text-primary hover:underline">
          Log in
        </Link>{" "}
        to cook new lessons (it&apos;s free).
      </p>
    );
  }
  return (
    <GenerateForm
      topic={topic}
      buttonLabel={buttonLabel}
      cookingMeme={pickForClient(templates["lightbulb-moment"])}
      notTechMeme={pickForClient(templates["robot-shrug"])}
    />
  );
}

// Send the browser only the fields <Meme /> needs.
function pickForClient(template: MemeTemplate | undefined) {
  if (!template) return null;
  const { imageUrl, width, height, altText, captionSlots } = template;
  return { imageUrl, width, height, altText, captionSlots };
}

// ---------- Helpers ----------

function LessonSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true">
      <p className="sr-only">Loading lesson…</p>
      <div className="h-6 w-40 animate-pulse rounded-full bg-muted" />
      <div className="h-12 w-3/4 animate-pulse rounded-2xl bg-muted" />
      <div className="h-24 animate-pulse rounded-3xl bg-muted" />
      <div className="h-80 animate-pulse rounded-3xl bg-muted" />
    </div>
  );
}

function titleCase(text: string) {
  return text.replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatDate(date: Date) {
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
}
