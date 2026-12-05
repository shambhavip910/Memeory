"use server";

// SERVER ACTIONS for the admin meme library.
// Every action starts with requireAdmin(): a Server Action is a public
// endpoint, so it must check who's calling, even though proxy.ts and the
// admin pages already do.

import { randomBytes } from "node:crypto";
import { eq } from "drizzle-orm";
import { imageSize } from "image-size";
import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/db";
import { memeTemplates } from "@/db/schema";
import { parseCaptionSlots } from "@/lib/caption-slots";
import { MEMES_TAG, getMemeTemplate } from "@/lib/memes";
import { requireAdmin } from "@/lib/session";
import { saveFile } from "@/lib/storage";

export type MemeFormState = { error?: string };

const MAX_BYTES = 4 * 1024 * 1024; // 4 MB
// Only these picture types. No SVG uploads: an SVG file can contain
// scripts, so letting anyone upload one is a security risk.
const ALLOWED_TYPES: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  webp: "image/webp",
  gif: "image/gif",
};

const fieldsSchema = z.object({
  name: z.string().trim().min(1, "Give the meme a name.").max(60),
  kind: z.enum(["meme", "cartoon"]),
  altText: z.string().trim().min(5, "Describe the picture for screen readers (5+ characters).").max(250),
  usageHint: z.string().trim().min(10, "Tell the AI when this meme fits (10+ characters).").max(400),
  tags: z
    .string()
    .transform((value) =>
      [...new Set(value.split(",").map((tag) => tag.trim().toLowerCase()).filter(Boolean))].slice(0, 12),
    ),
  sourceCredit: z
    .string()
    .trim()
    .max(150)
    .transform((value) => value || null),
  captionSlots: z.string(),
});

// "Robot Shrug!" -> "robot-shrug"
function slugify(text: string) {
  return (
    text
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40) || "meme"
  );
}

// Pick an id that isn't taken yet: robot-shrug, robot-shrug-2, ...
async function uniqueId(name: string) {
  const base = slugify(name);
  for (let n = 1; ; n++) {
    const id = n === 1 ? base : `${base}-${n}`;
    if (!(await getMemeTemplate(id))) return id;
  }
}

// Checks the uploaded file really is a picture, then stores it.
async function storeImage(file: File, id: string) {
  if (file.size > MAX_BYTES) return { error: "That image is over 4 MB. Try a smaller one." };

  const bytes = new Uint8Array(await file.arrayBuffer());
  // image-size reads the file's first bytes, so a renamed .exe can't
  // pretend to be a .png.
  let info: ReturnType<typeof imageSize>;
  try {
    info = imageSize(bytes);
  } catch {
    return { error: "That file isn't an image we can read." };
  }
  const contentType = ALLOWED_TYPES[info.type ?? ""];
  if (!contentType) return { error: "Use a PNG, JPG, WebP or GIF image." };
  if (info.width < 200 || info.height < 150) return { error: "The image is too small (min 200 × 150 px)." };

  // A random suffix makes every upload a new file name, so browsers never
  // show an old cached picture after you replace the image.
  const key = `memes/${id}-${randomBytes(4).toString("hex")}.${info.type}`;
  const imageUrl = await saveFile(key, bytes, contentType);
  return { imageUrl, width: info.width, height: info.height };
}

// Create (no id in the form) or update (id in the form) a template.
export async function saveMemeTemplate(_prev: MemeFormState, formData: FormData): Promise<MemeFormState> {
  await requireAdmin();

  const parsed = fieldsSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { captionSlots: slotsJson, ...fields } = parsed.data;

  const slots = parseCaptionSlots(slotsJson);
  if ("error" in slots) return { error: slots.error };

  const existingId = formData.get("id");
  const existing = typeof existingId === "string" && existingId ? await getMemeTemplate(existingId) : null;
  if (existingId && !existing) return { error: "This meme doesn't exist anymore." };

  const id = existing?.id ?? (await uniqueId(fields.name));
  const file = formData.get("image");
  const hasNewImage = file instanceof File && file.size > 0;
  if (!existing && !hasNewImage) return { error: "Pick an image to upload." };

  let image: { imageUrl: string; width: number; height: number } | undefined;
  if (hasNewImage) {
    try {
      const stored = await storeImage(file, id);
      if ("error" in stored) return { error: stored.error };
      image = stored;
    } catch (error) {
      console.error(error);
      return { error: "Uploading the image failed. Check the storage settings and try again." };
    }
  }

  const values = { ...fields, captionSlots: slots.slots, active: formData.get("active") === "on", ...image };

  if (existing) {
    await db.update(memeTemplates).set(values).where(eq(memeTemplates.id, id));
  } else {
    await db.insert(memeTemplates).values({ id, ...values, ...image! });
  }

  // Throw away the cached list of active memes (src/lib/memes.ts), so the
  // change shows up everywhere right away.
  updateTag(MEMES_TAG);
  redirect(`/admin/memes?saved=${id}`);
}

// The "Deactivate" / "Activate" button on the library page.
export async function setMemeActive(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const active = formData.get("active") === "true";
  await db.update(memeTemplates).set({ active }).where(eq(memeTemplates.id, id));
  updateTag(MEMES_TAG);
}
