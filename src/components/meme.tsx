import Image from "next/image";
import { cn } from "@/lib/utils";
import type { CaptionSlot } from "@/db/schema";

// <Meme />: a template image with captions drawn on top using CSS.
// No AI images: the picture is always a template from our library, and only
// the caption TEXT changes from lesson to lesson.
//
// No "use client" and no hooks, so it works in Server Components (lesson
// pages) and inside Client Components (the admin form's live preview).
//
// Usage:
//   <Meme template={template} captions={{ top: "git push --force", bottom: "on main" }} />

type MemeProps = {
  template: {
    imageUrl: string;
    width: number;
    height: number;
    altText: string;
    captionSlots: CaptionSlot[];
  };
  // Text per slot id. Slots without text stay empty.
  captions: Record<string, string>;
  // Alt text for THIS meme (Milestone 4: the AI writes one per lesson
  // section). Falls back to the template's own description.
  alt?: string;
  className?: string;
  // Show the slot outlines (admin preview).
  showSlots?: boolean;
  // Load right away instead of lazily (for memes at the top of a page).
  priority?: boolean;
};

export function Meme({ template, captions, alt, className, showSlots = false, priority = false }: MemeProps) {
  return (
    // container-type lets captions size themselves with "cqw" units:
    // 1cqw = 1% of the meme's width, so text scales with the image.
    <figure className={cn("relative overflow-hidden rounded-2xl bg-muted [container-type:inline-size]", className)}>
      <Image
        src={template.imageUrl}
        width={template.width}
        height={template.height}
        alt={alt ?? template.altText}
        // Memes are full width on phones, at most ~640px wide elsewhere.
        sizes="(max-width: 768px) 100vw, 640px"
        className="h-auto w-full"
        preload={priority}
        // Blob URLs (a file picked in the admin form) can't go through the
        // image optimizer, so show those as-is.
        unoptimized={template.imageUrl.startsWith("blob:")}
      />

      {template.captionSlots.map((slot) => {
        const text = captions[slot.id]?.trim();
        if (!text && !showSlots) return null;
        return (
          <div
            key={slot.id}
            className={cn(
              "absolute flex justify-center px-[1%] text-center",
              verticalAlign(slot),
              showSlots && "rounded-md border-2 border-dashed border-white/80 bg-black/10",
            )}
            style={{ left: `${slot.x}%`, top: `${slot.y}%`, width: `${slot.w}%`, height: `${slot.h}%` }}
          >
            {text && (
              <span className="meme-caption" style={{ fontSize: `${captionSize(slot, text)}cqw` }}>
                {text}
              </span>
            )}
          </div>
        );
      })}
    </figure>
  );
}

// Captions near the top hug the top edge, near the bottom hug the bottom.
function verticalAlign(slot: CaptionSlot) {
  const middle = slot.y + slot.h / 2;
  if (middle < 40) return "items-start";
  if (middle > 60) return "items-end";
  return "items-center";
}

// Long captions get smaller text so they still fit their slot.
// Result is in cqw (% of the meme's width).
function captionSize(slot: CaptionSlot, text: string) {
  const base = 7.5 * (slot.w / 92); // a full-width slot starts at 7.5% of the width
  const shrink = text.length > 18 ? Math.sqrt(18 / text.length) : 1;
  return Math.max(2.6, base * shrink);
}
