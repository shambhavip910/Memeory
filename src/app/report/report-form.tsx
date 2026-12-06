"use client";

// CLIENT COMPONENT: the report form. useActionState shows errors and the
// "thanks" message returned by the Server Action.

import Link from "next/link";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { FEEDBACK_CATEGORIES, FEEDBACK_LABELS } from "@/lib/feedback-labels";
import { type ReportState, sendReport } from "./actions";

export function ReportForm({ slug, section }: { slug: string; section?: number }) {
  const [state, formAction, pending] = useActionState<ReportState, FormData>(sendReport, {});

  if (state.done) {
    return (
      <div role="status" className="space-y-4">
        <p className="rounded-xl bg-primary/10 px-4 py-3 font-medium text-primary">
          Thanks! 🙌 An admin will review it soon.
        </p>
        <Link href={`/learn/${slug}`} className="font-medium text-primary hover:underline">
          ← Back to the lesson
        </Link>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-5">
      <input type="hidden" name="lesson" value={slug} />
      {section !== undefined && <input type="hidden" name="section" value={section} />}

      <fieldset className="space-y-2">
        <legend className="mb-2 text-sm font-medium">What&apos;s up?</legend>
        {FEEDBACK_CATEGORIES.map((category) => (
          <label key={category} className="flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 has-checked:border-primary has-checked:bg-primary/5">
            <input type="radio" name="category" value={category} required className="accent-(--primary)" />
            {FEEDBACK_LABELS[category]}
          </label>
        ))}
      </fieldset>

      <div className="space-y-2">
        <Label htmlFor="report-message">Details</Label>
        <Textarea
          id="report-message"
          name="message"
          required
          minLength={5}
          maxLength={1000}
          rows={5}
          placeholder="What's wrong, or what would make it better?"
          className="rounded-xl"
        />
      </div>

      {state.error && (
        <p role="alert" className="rounded-xl bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive">
          {state.error}
        </p>
      )}

      <Button type="submit" size="lg" className="h-11 rounded-xl px-6 text-base" disabled={pending}>
        {pending ? "Sending…" : "Send feedback"}
      </Button>
    </form>
  );
}
