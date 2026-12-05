"use client";

// CLIENT COMPONENT: the "Cook this lesson" button. It uses useActionState to
// call the Server Action (actions.ts) and to know when it's busy, so it can
// show the "cooking your lesson…" meme while the lesson is being written.

import { useActionState } from "react";
import { Meme } from "@/components/meme";
import { Button } from "@/components/ui/button";
import type { CaptionSlot } from "@/db/schema";
import { type GenerateState, generateLessonAction } from "../actions";

type TemplateForMeme = { imageUrl: string; width: number; height: number; altText: string; captionSlots: CaptionSlot[] };

export function GenerateForm({
  topic,
  buttonLabel,
  cookingMeme,
  notTechMeme,
}: {
  topic: string;
  buttonLabel: string;
  // Templates come from the server (the meme library); null if missing.
  cookingMeme: TemplateForMeme | null;
  notTechMeme: TemplateForMeme | null;
}) {
  const [state, formAction, pending] = useActionState<GenerateState, FormData>(generateLessonAction, {});

  if (pending) {
    return (
      <div role="status" className="space-y-4 text-center">
        {cookingMeme && (
          <Meme
            template={cookingMeme}
            captions={{ top: "Cooking your lesson…", bottom: "Memes take a moment" }}
            alt="A meme saying: Cooking your lesson… memes take a moment."
            className="mx-auto max-w-md"
          />
        )}
        <p className="animate-pulse text-lg font-medium">Cooking your lesson… 🍳</p>
        <p className="text-sm text-muted-foreground">This usually takes under a minute. Don&apos;t close the page.</p>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="topic" value={topic} />

      {state.notTech && (
        <div role="alert" className="space-y-3">
          {notTechMeme && (
            <Meme
              template={notTechMeme}
              captions={{ top: "Me: a tech lesson site", bottom: `You: “${topic}”` }}
              alt={`A meme saying: Me, a tech lesson site. You: ${topic}.`}
              className="mx-auto max-w-md"
            />
          )}
          <p className="rounded-xl bg-muted px-4 py-3 font-medium">{state.notTech}</p>
        </div>
      )}
      {state.error && (
        <p role="alert" className="rounded-xl bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive">
          {state.error}
        </p>
      )}

      {!state.notTech && (
        <Button type="submit" size="lg" className="h-11 rounded-xl px-6 text-base">
          {buttonLabel}
        </Button>
      )}
    </form>
  );
}
