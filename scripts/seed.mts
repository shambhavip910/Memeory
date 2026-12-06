// Loads the starter content:
//   - the starter cartoons (public/memes/*.svg) into the meme library
//   - the starter lessons (scripts/starter-lessons.json), free to read
//     without any AI credentials
//   - the starter "Did you know?" facts (scripts/starter-facts.json)
//   npm run db:seed
//
// Safe to run again: anything that already exists is skipped, so your
// edits are never overwritten. Like make-admin, this runs outside Next.js,
// so it talks to Postgres directly with the `pg` driver.
import { readFile } from "node:fs/promises";
import pg from "pg";
import { lessonContentSchema, SLUG_PATTERN } from "../src/lib/lessons/content.ts";

const topBottom = [
  { id: "top", label: "Top text", x: 4, y: 3, w: 92, h: 24 },
  { id: "bottom", label: "Bottom text", x: 4, y: 73, w: 92, h: 24 },
];
const leftRight = [
  { id: "left", label: "Left panel", x: 2, y: 70, w: 46, h: 27 },
  { id: "right", label: "Right panel", x: 52, y: 70, w: 46, h: 27 },
];

// All starter images are original Memeory drawings, 800 × 600.
const starters = [
  {
    id: "robot-shrug",
    name: "Robot Shrug",
    altText: "A cartoon robot shrugging with both arms up, question marks floating around its head.",
    usageHint: "Confusion or 'nobody knows why': unexplained bugs, 'works on my machine', vague error messages, magic config.",
    tags: ["confusion", "shrug", "debugging", "reaction"],
    captionSlots: topBottom,
  },
  {
    id: "server-fire",
    name: "Server On Fire",
    altText: "A cartoon server rack with flames on top, red warning lights blinking and smoke puffs.",
    usageHint: "Things going badly wrong in production: outages, overloaded servers, missing error handling, no backups.",
    tags: ["production", "outage", "disaster", "devops"],
    captionSlots: topBottom,
  },
  {
    id: "bug-hunt",
    name: "Bug Hunt",
    altText: "A cartoon magnifying glass closely inspecting a small red ladybug.",
    usageHint: "Investigating or finding the cause of a problem: debugging, reading logs, testing, code review.",
    tags: ["debugging", "testing", "investigation"],
    captionSlots: topBottom,
  },
  {
    id: "two-doors",
    name: "Two Doors",
    altText: "Two cartoon doors side by side: a dusty grey door covered in cobwebs, and a shiny golden door glowing.",
    usageHint: "Comparing two options, old vs new, the bad way vs the good way. Left panel = worse option, right panel = better option.",
    tags: ["comparison", "choice", "old-vs-new"],
    captionSlots: leftRight,
  },
  {
    id: "lightbulb-moment",
    name: "Lightbulb Moment",
    altText: "A smiling cartoon light bulb glowing brightly, with light rays around it.",
    usageHint: "The 'aha!' moment when a concept finally clicks, a smart trick, or the key takeaway of a section.",
    tags: ["aha", "idea", "takeaway", "happy"],
    captionSlots: topBottom,
  },
];

const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
try {
  let added = 0;
  for (const meme of starters) {
    const result = await client.query(
      `insert into meme_templates
         (id, name, kind, image_url, width, height, alt_text, tags, usage_hint, caption_slots, source_credit)
       values ($1, $2, 'cartoon', $3, 800, 600, $4, $5, $6, $7::jsonb, 'Original Memeory cartoon')
       on conflict (id) do nothing`,
      [meme.id, meme.name, `/memes/${meme.id}.svg`, meme.altText, meme.tags, meme.usageHint, JSON.stringify(meme.captionSlots)],
    );
    added += result.rowCount ?? 0;
  }
  console.log(`Added ${added} starter cartoon(s); ${starters.length - added} were already there.`);

  // Starter lessons: checked against the same rules as AI-written ones.
  const starterLessons: unknown[] = JSON.parse(await readFile(new URL("./starter-lessons.json", import.meta.url), "utf8"));
  let addedLessons = 0;
  let updatedLessons = 0;
  for (const raw of starterLessons) {
    const slug = (raw as { slug?: string }).slug ?? "";
    const lesson = lessonContentSchema.safeParse(raw);
    if (!SLUG_PATTERN.test(slug) || !lesson.success) {
      throw new Error(`Starter lesson "${slug}" breaks the lesson rules: ${lesson.error?.message ?? "bad slug"}`);
    }
    const l = lesson.data;
    const result = await client.query(
      `insert into lessons
         (slug, title, category, tldr, eli5, sections, example, key_terms, takeaways, related_slugs, generated_by)
       values ($1, $2, $3, $4, $5, $6::jsonb, $7, $8::jsonb, $9::jsonb, $10, 'starter')
       -- Already there? Refresh it with this file's version, but ONLY if it's
       -- still an untouched starter (never overwrite an edited/AI lesson).
       on conflict (slug) do update set
         title = excluded.title, category = excluded.category, tldr = excluded.tldr,
         eli5 = excluded.eli5, sections = excluded.sections, example = excluded.example,
         key_terms = excluded.key_terms, takeaways = excluded.takeaways,
         related_slugs = excluded.related_slugs, updated_at = now()
       where lessons.generated_by = 'starter' and lessons.version = 1
         and (lessons.title, lessons.category, lessons.tldr, lessons.eli5, lessons.sections, lessons.example,
              lessons.key_terms, lessons.takeaways, lessons.related_slugs)
             is distinct from (excluded.title, excluded.category, excluded.tldr, excluded.eli5, excluded.sections,
              excluded.example, excluded.key_terms, excluded.takeaways, excluded.related_slugs)
       returning (xmax = 0) as inserted`,
      [slug, l.title, l.category, l.tldr, l.eli5, JSON.stringify(l.sections), l.example,
       JSON.stringify(l.keyTerms), JSON.stringify(l.takeaways), l.relatedSlugs],
    );
    // xmax = 0 is Postgres's way of saying "this row was inserted, not updated".
    if (result.rows[0]?.inserted) addedLessons++;
    else if (result.rowCount) updatedLessons++;
  }
  console.log(
    `Starter lessons: ${addedLessons} added, ${updatedLessons} updated, ${starterLessons.length - addedLessons - updatedLessons} unchanged.`,
  );

  // Starter "Did you know?" facts (Milestone 8's daily toast). Only added
  // when there are no facts at all yet, so admin edits are never undone.
  const { rows: factRows } = await client.query<{ total: string }>("select count(*) as total from facts");
  if (Number(factRows[0].total) === 0) {
    const starterFacts: { text: string; templateId: string; captions: Record<string, string>; relatedSlug: string }[] = JSON.parse(
      await readFile(new URL("./starter-facts.json", import.meta.url), "utf8"),
    );
    for (const fact of starterFacts) {
      await client.query(
        `insert into facts (text, template_id, captions, related_slug, status) values ($1, $2, $3::jsonb, $4, 'approved')`,
        [fact.text, fact.templateId, JSON.stringify(fact.captions), fact.relatedSlug],
      );
    }
    console.log(`Added ${starterFacts.length} starter facts.`);
  } else {
    console.log("Facts already exist; starter facts skipped.");
  }
} finally {
  await client.end();
}
