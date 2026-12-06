import { eq } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ConfirmButton } from "@/components/confirm-button";
import { Meme } from "@/components/meme";
import { Badge } from "@/components/ui/badge";
import { db } from "@/db";
import { lessons } from "@/db/schema";
import { getAllFactsForAdmin } from "@/lib/facts";
import { aiWriterEnabled } from "@/lib/lessons/writers";
import { getActiveMemeTemplates, getMemeTemplatesForLessons } from "@/lib/memes";
import { requireAdmin } from "@/lib/session";
import { deleteFact, setFactStatus } from "./actions";
import { DraftFactsButton, NewFactForm } from "./fact-forms";

export const metadata: Metadata = { title: "Facts · Admin" };

// "Did you know?" facts for the daily toast (Milestone 8).
// Drafts (from the AI) are only shown to users after you approve them.
export default function FactsPage() {
  return (
    <div className="space-y-8">
      <h1 className="text-4xl font-extrabold">“Did you know?” facts</h1>
      <Suspense fallback={<p className="text-muted-foreground">Loading…</p>}>
        <Facts />
      </Suspense>
    </div>
  );
}

async function Facts() {
  await requireAdmin();
  const [allFacts, pickable, templates, lessonRows] = await Promise.all([
    getAllFactsForAdmin(),
    getActiveMemeTemplates(),
    getMemeTemplatesForLessons(),
    db.select({ slug: lessons.slug, title: lessons.title }).from(lessons).where(eq(lessons.status, "published")).orderBy(lessons.title),
  ]);

  return (
    <>
      <section aria-labelledby="new-fact" className="liquid-glass space-y-4 rounded-3xl p-6">
        <h2 id="new-fact" className="text-xl font-bold">
          Add a fact
        </h2>
        <NewFactForm templates={pickable} lessons={lessonRows} />
      </section>

      <section aria-labelledby="all-facts" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="all-facts" className="text-xl font-bold">
            All facts ({allFacts.length})
          </h2>
          <DraftFactsButton aiEnabled={aiWriterEnabled} />
        </div>
        {allFacts.length === 0 && <p className="text-muted-foreground">No facts yet. Run `npm run db:seed` for the starter facts.</p>}
        <ul className="grid gap-4 md:grid-cols-2">
          {allFacts.map((fact) => {
            const template = templates[fact.templateId];
            return (
              <li key={fact.id} className="liquid-glass space-y-3 rounded-3xl p-4">
                <div className="flex items-center gap-2">
                  <Badge variant={fact.status === "approved" ? "secondary" : "destructive"}>{fact.status}</Badge>
                  {fact.relatedSlug && (
                    <Link href={`/learn/${fact.relatedSlug}`} className="text-sm text-primary hover:underline">
                      /learn/{fact.relatedSlug}
                    </Link>
                  )}
                </div>
                <p>{fact.text}</p>
                {template && <Meme template={template} captions={fact.captions} alt={fact.text} className="max-w-xs" />}
                <div className="flex gap-2">
                  <form action={setFactStatus}>
                    <input type="hidden" name="id" value={fact.id} />
                    <input type="hidden" name="status" value={fact.status === "approved" ? "draft" : "approved"} />
                    <button
                      type="submit"
                      className={
                        fact.status === "approved"
                          ? "rounded-lg border px-3 py-1.5 text-sm font-medium hover:bg-muted"
                          : "rounded-lg bg-primary-strong px-3 py-1.5 text-sm font-medium text-primary-foreground"
                      }
                    >
                      {fact.status === "approved" ? "Unapprove" : "Approve"}
                    </button>
                  </form>
                  <form action={deleteFact}>
                    <input type="hidden" name="id" value={fact.id} />
                    <ConfirmButton message="Delete this fact?" className="rounded-lg px-3 py-1.5 text-sm font-medium text-destructive hover:bg-destructive/10">
                      Delete
                    </ConfirmButton>
                  </form>
                </div>
              </li>
            );
          })}
        </ul>
      </section>
    </>
  );
}
