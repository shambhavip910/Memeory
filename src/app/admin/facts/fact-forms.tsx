"use client";

// CLIENT COMPONENTS for /admin/facts: the "add a fact" form (with a live
// meme preview) and the "draft with AI" button.

import { useActionState, useState } from "react";
import { Meme } from "@/components/meme";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { MemeTemplate } from "@/db/schema";
import { createFact, draftFacts, type FactFormState } from "./actions";

function Message({ state }: { state: FactFormState }) {
  if (state.error)
    return (
      <p role="alert" className="text-sm font-medium text-destructive">
        {state.error}
      </p>
    );
  if (state.success)
    return (
      <p role="status" className="text-sm font-medium text-primary">
        {state.success}
      </p>
    );
  return null;
}

export function NewFactForm({ templates, lessons }: { templates: MemeTemplate[]; lessons: { slug: string; title: string }[] }) {
  const [state, formAction, pending] = useActionState<FactFormState, FormData>(createFact, {});
  const [templateId, setTemplateId] = useState(templates[0]?.id ?? "");
  const [captions, setCaptions] = useState<Record<string, string>>({});
  const template = templates.find((t) => t.id === templateId);

  return (
    <form action={formAction} className="grid gap-5 md:grid-cols-[1fr_18rem]">
      <div className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="fact-text">Fact</Label>
          <Textarea id="fact-text" name="text" required minLength={10} maxLength={300} rows={3} className="rounded-xl" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="fact-template">Meme</Label>
          <select
            id="fact-template"
            name="templateId"
            value={templateId}
            onChange={(event) => {
              setTemplateId(event.target.value);
              setCaptions({});
            }}
            className="h-10 w-full rounded-xl border bg-background px-3"
          >
            {templates.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </div>
        {template?.captionSlots.map((slot) => (
          <div key={slot.id} className="space-y-1.5">
            <Label htmlFor={`fact-caption-${slot.id}`}>Caption: {slot.label}</Label>
            <Input
              id={`fact-caption-${slot.id}`}
              maxLength={120}
              value={captions[slot.id] ?? ""}
              onChange={(event) => setCaptions({ ...captions, [slot.id]: event.target.value })}
            />
          </div>
        ))}
        {/* The captions travel to the server as one JSON text field. */}
        <input type="hidden" name="captions" value={JSON.stringify(captions)} />
        <div className="space-y-1.5">
          <Label htmlFor="fact-lesson">“Learn more” lesson</Label>
          <select id="fact-lesson" name="relatedSlug" className="h-10 w-full rounded-xl border bg-background px-3" defaultValue="">
            <option value="">None</option>
            {lessons.map((lesson) => (
              <option key={lesson.slug} value={lesson.slug}>
                {lesson.title}
              </option>
            ))}
          </select>
        </div>
        <Message state={state} />
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : "Add fact (goes live)"}
        </Button>
      </div>
      {template && <Meme template={template} captions={captions} alt="Preview of the fact's meme" showSlots />}
    </form>
  );
}

export function DraftFactsButton({ aiEnabled }: { aiEnabled: boolean }) {
  const [state, formAction, pending] = useActionState<FactFormState>(draftFacts, {});
  return (
    <form action={formAction} className="flex flex-wrap items-center gap-3">
      <Button type="submit" variant="outline" disabled={pending || !aiEnabled}>
        {pending ? "Drafting…" : "🤖 Draft 5 facts with AI"}
      </Button>
      {!aiEnabled && <p className="text-sm text-muted-foreground">Needs LESSON_WRITER=claude.</p>}
      <Message state={state} />
    </form>
  );
}
