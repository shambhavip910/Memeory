"use server";

import { eq } from "drizzle-orm";
import { db } from "@/db";
import { user } from "@/db/schema";
import { getCurrentUser } from "@/lib/session";

// Remember that this user saw today's fact, so they get at most one a day.
// Called by the toast right after it appears.
export async function markFactShown() {
  const current = await getCurrentUser();
  if (!current) return;
  await db.update(user).set({ lastFactShownAt: new Date() }).where(eq(user.id, current.id));
}
