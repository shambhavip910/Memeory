import { eq } from "drizzle-orm";
import { io } from "next/cache";
import { db } from "@/db";
import { user } from "@/db/schema";
import { getApprovedFacts } from "@/lib/facts";
import { getMemeTemplatesForLessons } from "@/lib/memes";
import { getCurrentUser } from "@/lib/session";
import { FactToast } from "./fact-toast";

// SERVER COMPONENT in the root layout (inside <Suspense>): picks a random
// approved fact and hands it to the FactToast client component, which
// decides whether to show it today.
//
// It reads the login cookie and picks a random fact, so it's request-time
// work; the rest of the page doesn't wait for it.
export async function DidYouKnow() {
  const [current, facts, templates] = await Promise.all([getCurrentUser(), getApprovedFacts(), getMemeTemplatesForLessons()]);
  if (facts.length === 0) return null;

  let lastShownAt: Date | null = null;
  if (current) {
    const [row] = await db.select({ at: user.lastFactShownAt }).from(user).where(eq(user.id, current.id));
    lastShownAt = row?.at ?? null;
  }

  await io(); // tells Next.js the random pick below must happen per request
  const fact = pickRandom(facts);
  const template = templates[fact.templateId];

  return (
    <FactToast
      fact={{ id: fact.id, text: fact.text, captions: fact.captions, relatedSlug: fact.relatedSlug }}
      template={
        template
          ? { imageUrl: template.imageUrl, width: template.width, height: template.height, altText: template.altText, captionSlots: template.captionSlots }
          : null
      }
      mode={current ? "account" : "local"}
      lastShownAt={lastShownAt?.toISOString() ?? null}
    />
  );
}

// Outside the component: components should be "pure" (same input, same
// output), so the random choice lives in a plain helper function.
function pickRandom<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}
