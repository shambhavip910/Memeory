import "server-only";
import { desc, eq } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/db";
import { facts } from "@/db/schema";

// "Did you know?" facts.
// Approved facts are the same for everyone, so they're cached under the
// "facts" tag; admin changes call updateTag("facts").
export const FACTS_TAG = "facts";

export async function getApprovedFacts() {
  "use cache";
  cacheTag(FACTS_TAG);
  cacheLife("days");

  return db.select().from(facts).where(eq(facts.status, "approved"));
}

// Admin list: drafts first (they need a decision), then newest.
export async function getAllFactsForAdmin() {
  return db.select().from(facts).orderBy(desc(eq(facts.status, "draft")), desc(facts.createdAt));
}
