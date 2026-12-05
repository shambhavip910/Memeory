// Loads the starter cartoons (public/memes/*.svg) into the meme library.
//   npm run db:seed
//
// Safe to run again: templates that already exist are skipped, so your
// edits are never overwritten. Like make-admin, this runs outside Next.js,
// so it talks to Postgres directly with the `pg` driver.
import pg from "pg";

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
} finally {
  await client.end();
}
