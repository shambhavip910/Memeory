import Link from "next/link";
import { FollowText } from "@/components/effects/follow-text";
import { Meme } from "@/components/meme";
import { ToastDemo } from "@/components/toast-demo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getRecentLessons } from "@/lib/lessons/queries";
import { getActiveMemeTemplates } from "@/lib/memes";

// PAGE: app/page.tsx is the "/" route. It's a SERVER COMPONENT, so this whole
// page is built to HTML ahead of time; only the small Client Components inside
// it (FollowText, ToastDemo) ship JavaScript.
//
// Temporary "vibe check" page from Milestone 1. Milestone 5 replaces it with
// the real home page (search, categories, popular topics).

const effects = [
  {
    emoji: "🌅",
    name: "Sunset scroll",
    where: "Whole site · light mode",
    how: "Scroll down: the sky turns golden, then dusky pink.",
  },
  {
    emoji: "🔦",
    name: "Flashlight mode",
    where: "Whole site · dark mode",
    how: "Click the flashlight button up top, then move your mouse around.",
  },
  {
    emoji: "🫧",
    name: "Liquid glass",
    where: "Navbar & cards",
    how: "Frosted glass cards over the sky (light), solid Zenkai-style cards (dark).",
  },
  {
    emoji: "🐍",
    name: "Follow text",
    where: "Hero sections",
    how: "Wiggle your cursor over the big heading box above.",
  },
  {
    emoji: "📖",
    name: "Book flip",
    where: "Lesson pages",
    how: "Open any lesson below and flip through its sections like a comic book.",
  },
];

const milestones = [
  "Project setup, styling & database",
  "Sign up, log in & roles",
  "Meme library",
  "AI lessons + lesson page",
  "Home page, browse & search",
  "Your workspace (notes + saved memes)",
  "Feedback + admin dashboard",
  "“Did you know?” welcome toast",
  "Polish: loading, empty & error states",
];

export default function HomePage() {
  return (
    <div className="space-y-16">
      <FollowText
        text="learn it. meme it. remember it."
        className="liquid-glass rounded-3xl px-6 py-14 sm:px-12 sm:py-20"
      >
        <Badge variant="secondary">Milestone 4 · lessons</Badge>
        <h1 className="mt-4 max-w-2xl text-4xl font-extrabold sm:text-6xl">
          Tech topics, explained with <span className="text-primary">memes</span>.
        </h1>
        <p className="mt-4 max-w-xl text-lg text-muted-foreground">
          Bite-sized lessons in simple words, where every idea comes with a meme so it actually
          sticks. Search and your workspace arrive in the next milestones.
        </p>
        <TopicForm />
        <div className="mt-6">
          <ToastDemo />
        </div>
      </FollowText>

      <LessonList />

      <MemeShowcase />

      <section aria-labelledby="effects-heading">
        <h2 id="effects-heading" className="text-3xl font-bold">
          The vibe, in 5 effects
        </h2>
        <p className="mt-2 text-muted-foreground">
          Picked from your list. Each one is decoration only: the site works without them.
        </p>
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {effects.map((effect) => (
            <li key={effect.name} className="liquid-glass rounded-3xl p-6">
              <span aria-hidden="true" className="text-3xl">
                {effect.emoji}
              </span>
              <h3 className="mt-3 text-xl font-bold">{effect.name}</h3>
              <p className="text-sm font-medium text-primary">{effect.where}</p>
              <p className="mt-2 text-muted-foreground">{effect.how}</p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="roadmap-heading">
        <h2 id="roadmap-heading" className="text-3xl font-bold">
          Build roadmap
        </h2>
        <ol className="mt-6 space-y-3">
          {milestones.map((milestone, i) => (
            <li key={milestone} className="liquid-glass flex items-center gap-4 rounded-2xl px-5 py-4">
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary-strong font-heading font-bold text-primary-foreground">
                {i + 1}
              </span>
              <span className="font-medium">{milestone}</span>
              {i === 3 && <Badge className="ml-auto">you are here</Badge>}
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}

// Demo captions for a few library templates (English + Hindi). Lessons get
// captions like these for every section.
const demoCaptions: Record<string, Record<string, string>> = {
  drake: { no: "Reading the docs", yes: "Reading a meme about the docs" },
  "baburao-dhak-dhak": { top: "Deploying on a Friday evening" },
  "woman-yelling-at-cat": { woman: "WHY IS IT UNDEFINED?!", cat: "You never returned anything" },
  "rasode-mein-kaun-tha": { top: "Main branch pe direct push", bottom: "Kisne kiya?" },
  "expanding-brain": {
    level1: "console.log",
    level2: "console.log(\"here\")",
    level3: "console.log(\"here 2\")",
    level4: "Actually using the debugger",
  },
  "robot-shrug": { top: "My code works", bottom: "I have no idea why" },
};

// Reads the meme library through getActiveMemeTemplates(), which is cached
// ("use cache" in src/lib/memes.ts). That's why this page can still be
// pre-built: the database isn't asked on every visit.
async function MemeShowcase() {
  // Only the templates we wrote demo captions for, in that order.
  const byId = new Map((await getActiveMemeTemplates()).map((template) => [template.id, template]));
  const templates = Object.keys(demoCaptions).flatMap((id) => byId.get(id) ?? []);
  if (templates.length === 0) return null;

  return (
    <section aria-labelledby="memes-heading">
      <h2 id="memes-heading" className="text-3xl font-bold">
        Fresh from the meme library
      </h2>
      <p className="mt-2 text-muted-foreground">
        Blank templates + captions drawn on top with CSS. Admins manage these at /admin/memes.
      </p>
      <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {templates.map((template) => (
          <li key={template.id} className="liquid-glass rounded-3xl p-3">
            <Meme
              template={template}
              captions={demoCaptions[template.id]}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}

// A plain HTML form: submitting it goes to /learn/start?topic=..., a Route
// Handler (src/app/learn/start/route.ts) that sends you on to the lesson.
// Works with no JavaScript at all. Milestone 5 swaps in live suggestions.
function TopicForm() {
  return (
    <form action="/learn/start" method="get" className="mt-8 flex max-w-xl flex-col gap-3 sm:flex-row">
      <label htmlFor="topic" className="sr-only">
        Tech topic
      </label>
      <Input
        id="topic"
        name="topic"
        required
        maxLength={80}
        placeholder="Try “Docker”, “JWT” or “React hooks”"
        className="h-11 flex-1 rounded-xl bg-background/70 px-4 text-base"
      />
      <Button type="submit" size="lg" className="h-11 rounded-xl px-6 text-base">
        Learn it
      </Button>
    </form>
  );
}

// getRecentLessons() is cached ("use cache"), so this list is part of the
// pre-built page. Generating a lesson calls updateTag("lessons") to refresh it.
async function LessonList() {
  const lessons = await getRecentLessons();
  if (lessons.length === 0) return null;

  return (
    <section aria-labelledby="lessons-heading">
      <h2 id="lessons-heading" className="text-3xl font-bold">
        Lessons ready to read
      </h2>
      <p className="mt-2 text-muted-foreground">Newest first. Each one is a 3–5 minute read.</p>
      <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {lessons.map((lesson) => (
          <li key={lesson.slug}>
            <Link
              href={`/learn/${lesson.slug}`}
              className="liquid-glass block h-full rounded-3xl p-6 transition-transform hover:-translate-y-1"
            >
              <p className="text-sm font-medium text-primary">{lesson.category}</p>
              <h3 className="mt-1 text-xl font-bold">{lesson.title}</h3>
              <p className="mt-2 line-clamp-3 text-muted-foreground">{lesson.tldr}</p>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
