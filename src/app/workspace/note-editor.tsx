"use client";

// CLIENT COMPONENT: the note editor. "use client" because it switches
// between Write and Preview as you click, and shows the live preview.
// Saving goes through the Server Action saveNote (actions.ts).

import Link from "next/link";
import { useActionState, useState } from "react";
import { Markdown } from "@/components/markdown";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { type NoteFormState, saveNote } from "./actions";

type NoteDraft = { id?: string; title: string; content: string; tags: string[]; lessonSlug?: string | null };

export function NoteEditor({ note }: { note: NoteDraft }) {
  const [state, formAction, pending] = useActionState<NoteFormState, FormData>(saveNote, {});
  const [content, setContent] = useState(note.content);
  // Existing notes open in Preview, new ones in Write.
  const [mode, setMode] = useState<"write" | "preview">(note.id && note.content ? "preview" : "write");

  return (
    <form action={formAction} className="space-y-5">
      {note.id && <input type="hidden" name="id" value={note.id} />}

      <div className="space-y-2">
        <Label htmlFor="note-title">Title</Label>
        <Input id="note-title" name="title" required maxLength={120} defaultValue={note.title} className="h-11 rounded-xl text-base" />
      </div>

      <div className="space-y-2">
        <Label htmlFor="note-tags">Tags</Label>
        <Input
          id="note-tags"
          name="tags"
          defaultValue={note.tags.join(", ")}
          placeholder="docker, devops, exam"
          aria-describedby="note-tags-hint"
          className="h-11 rounded-xl"
        />
        <p id="note-tags-hint" className="text-xs text-muted-foreground">
          Separate tags with commas.
        </p>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="note-content">Note</Label>
          {/* Two buttons acting as tabs: Write / Preview */}
          <div role="group" aria-label="Editor mode" className="flex rounded-lg border p-0.5 text-sm">
            {(["write", "preview"] as const).map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={mode === option}
                onClick={() => setMode(option)}
                className={cn("rounded-md px-3 py-1 font-medium capitalize", mode === option && "bg-muted")}
              >
                {option}
              </button>
            ))}
          </div>
        </div>
        {/* The textarea stays in the form even in Preview mode (just hidden),
            so its text is always sent when you save. */}
        <Textarea
          id="note-content"
          name="content"
          value={content}
          onChange={(event) => setContent(event.target.value)}
          rows={16}
          maxLength={20000}
          placeholder={"Write in markdown: **bold**, - lists, ## headings, [links](https://…)"}
          hidden={mode === "preview"}
          className="rounded-xl font-mono text-sm"
        />
        {mode === "preview" && (
          <div className="min-h-64 rounded-xl border bg-background/60 p-4">
            {content.trim() ? <Markdown>{content}</Markdown> : <p className="text-muted-foreground">Nothing to preview yet.</p>}
          </div>
        )}
        <p className="text-xs text-muted-foreground">Markdown supported.</p>
      </div>

      {note.lessonSlug && (
        <p className="text-sm">
          Linked lesson:{" "}
          <Link href={`/learn/${note.lessonSlug}`} className="font-medium text-primary hover:underline">
            /learn/{note.lessonSlug}
          </Link>
        </p>
      )}

      {state.error && (
        <p role="alert" className="rounded-xl bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive">
          {state.error}
        </p>
      )}

      <div className="flex flex-wrap gap-3">
        <Button type="submit" size="lg" className="h-11 rounded-xl px-6 text-base" disabled={pending}>
          {pending ? "Saving…" : "Save note"}
        </Button>
        <Link href="/workspace" className="inline-flex h-11 items-center rounded-xl px-4 font-medium hover:bg-muted">
          Cancel
        </Link>
      </div>
    </form>
  );
}
