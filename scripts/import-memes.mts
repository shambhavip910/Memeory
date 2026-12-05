// Imports popular meme templates (English + Hindi) into the meme library.
//   npm run memes:import
//
// The list lives in scripts/meme-templates.json: just links, names and
// caption positions. The images themselves are downloaded here and stored
// exactly like admin uploads (src/lib/storage.ts): in public/uploads/ on
// your computer (git-ignored, so they never land in the public GitHub repo),
// or in Cloudflare R2 once the R2_* variables are set.
//
// These pictures belong to their owners (films, TV shows, photographers).
// Each one gets a source credit, and an admin can deactivate any template
// at /admin/memes if someone asks us to stop using it.
//
// Safe to run again: templates that already exist are skipped.
import { readFile } from "node:fs/promises";
import { imageSize } from "image-size";
import pg from "pg";
// storage.ts is marked "server-only". The npm script runs Node with
// --conditions=react-server, which tells that guard "this is server code".
import { saveFile, storageMode } from "../src/lib/storage.ts";

type TemplateEntry = {
  id: string;
  name: string;
  sourceUrl: string;
  altText: string;
  usageHint: string;
  tags: string[];
  captionSlots: { id: string; label: string; x: number; y: number; w: number; h: number }[];
};

const IMAGE_TYPES: Record<string, string> = { png: "image/png", jpg: "image/jpeg", webp: "image/webp", gif: "image/gif" };

const templates: TemplateEntry[] = JSON.parse(await readFile(new URL("./meme-templates.json", import.meta.url), "utf8"));

const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
console.log(`Storing images in: ${storageMode}`);
try {
  const existing = new Set(
    (await client.query<{ id: string }>("select id from meme_templates")).rows.map((row) => row.id),
  );
  let added = 0;
  for (const template of templates) {
    if (existing.has(template.id)) continue;

    const response = await fetch(template.sourceUrl);
    if (!response.ok) {
      console.warn(`Skipped ${template.id}: download failed (${response.status})`);
      continue;
    }
    const bytes = new Uint8Array(await response.arrayBuffer());

    // Trust the file's bytes, not its name: is it really an image we allow?
    const size = imageSize(bytes);
    const contentType = size.type ? IMAGE_TYPES[size.type] : undefined;
    if (!contentType || !size.width || !size.height) {
      console.warn(`Skipped ${template.id}: not a PNG/JPG/WebP/GIF image`);
      continue;
    }

    const extension = size.type === "jpg" ? "jpg" : size.type;
    const imageUrl = await saveFile(`memes/${template.id}.${extension}`, bytes, contentType);

    await client.query(
      `insert into meme_templates
         (id, name, kind, image_url, width, height, alt_text, tags, usage_hint, caption_slots, source_credit)
       values ($1, $2, 'meme', $3, $4, $5, $6, $7, $8, $9::jsonb, $10)
       on conflict (id) do nothing`,
      [
        template.id,
        template.name,
        imageUrl,
        size.width,
        size.height,
        template.altText,
        template.tags,
        template.usageHint,
        JSON.stringify(template.captionSlots),
        `Blank template via imgflip.com (${template.sourceUrl}). Image © its original owner.`,
      ],
    );
    added++;
    console.log(`Added ${template.id} (${size.width}×${size.height})`);
  }
  console.log(`Added ${added} meme template(s); ${templates.length - added} were already there or skipped.`);
} finally {
  await client.end();
}
