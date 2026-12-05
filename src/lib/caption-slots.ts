import { z } from "zod";
import type { CaptionSlot } from "@/db/schema";

// Ready-made caption layouts for the admin form. Numbers are percentages of
// the image (see CaptionSlot in src/db/schema.ts). No "server-only" here:
// the admin form's live preview uses these in the browser too.
export const CAPTION_PRESETS = {
  "top-bottom": {
    label: "Top + bottom",
    slots: [
      { id: "top", label: "Top text", x: 4, y: 3, w: 92, h: 24 },
      { id: "bottom", label: "Bottom text", x: 4, y: 73, w: 92, h: 24 },
    ],
  },
  top: {
    label: "Top only",
    slots: [{ id: "top", label: "Top text", x: 4, y: 3, w: 92, h: 26 }],
  },
  bottom: {
    label: "Bottom only",
    slots: [{ id: "bottom", label: "Bottom text", x: 4, y: 71, w: 92, h: 26 }],
  },
  "left-right": {
    label: "Left + right panels",
    slots: [
      { id: "left", label: "Left panel", x: 2, y: 70, w: 46, h: 27 },
      { id: "right", label: "Right panel", x: 52, y: 70, w: 46, h: 27 },
    ],
  },
} satisfies Record<string, { label: string; slots: CaptionSlot[] }>;

export type CaptionPresetKey = keyof typeof CAPTION_PRESETS;

// Rules for one slot. Used to check "custom" layouts typed by the admin.
const percent = z.number().min(0).max(100);
const slotSchema = z
  .object({
    id: z.string().regex(/^[a-z0-9-]{1,20}$/, "Slot ids are short lowercase words, like \"top\"."),
    label: z.string().trim().min(1).max(40),
    x: percent,
    y: percent,
    w: percent.min(5),
    h: percent.min(5),
  })
  .refine((s) => s.x + s.w <= 100 && s.y + s.h <= 100, "A caption slot sticks out of the image.");

export const captionSlotsSchema = z
  .array(slotSchema)
  .min(1, "Add at least one caption slot.")
  .max(6, "Six caption slots at most.")
  .refine((slots) => new Set(slots.map((s) => s.id)).size === slots.length, "Two slots have the same id.");

// Turns the JSON text from the form into checked slots, or an error message.
export function parseCaptionSlots(json: string): { slots: CaptionSlot[] } | { error: string } {
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch {
    return { error: "The custom caption layout isn't valid JSON." };
  }
  const parsed = captionSlotsSchema.safeParse(raw);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  return { slots: parsed.data };
}
