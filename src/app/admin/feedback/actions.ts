"use server";

import { eq } from "drizzle-orm";
import { refresh } from "next/cache";
import { db } from "@/db";
import { feedback } from "@/db/schema";
import { requireAdmin } from "@/lib/session";

// Approve or reject a report, with an optional note for the record.
export async function reviewFeedback(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const status = formData.get("status");
  if (!/^[0-9a-f-]{36}$/i.test(id) || (status !== "approved" && status !== "rejected" && status !== "pending")) return;

  const adminNote = String(formData.get("adminNote") ?? "").trim().slice(0, 1000) || null;
  await db.update(feedback).set({ status, adminNote }).where(eq(feedback.id, id));
  refresh(); // re-render the queue with the new status
}
