"use client";

// CLIENT COMPONENT: the admin lesson editor.
//
// The whole lesson lives in ONE piece of React state (`content`). Every
// input changes a bit of it; "Preview" draws it with <LessonPreview />;
// "Publish" sends it to the Server Action publishLessonEdit, which checks
// it again on the server and keeps the previous version for rollback.
//
// "Regenerate with AI" asks the server for an improved draft and loads it
// into the same state, so you can preview and tweak it before publishing.

import { useId, useState, useTransition } from "react";
import { LessonPreview } from "@/components/lesson-preview";
import { Meme } from "@/components/meme";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { MemeTemplate } from "@/db/schema";
import { LESSON_CATEGORIES, type LessonContent } from "@/lib/lessons/content";
import { toSlug } from "@/lib/lessons/slug";
import { cn } from "@/lib/utils";
import { publishLessonEdit, regenerateLessonDraft } from "../../actions";

type Section = LessonContent["sections"][number];

export function LessonEditor({
  slug,
  initial,
  pickable,
  templates,
  aiEnabled,
  feedback,
}: {
  slug: string;
  initial: LessonContent;
  pickable: MemeTemplate[]; // active templates (to choose from)
  templates: Record<string, MemeTemplate>; // every template (to draw any meme)
  aiEnabled: boolean;
  feedback?: { id: string; text: string };
}) {
  const [content, setContent] = useState<LessonContent>(initial);
  const [source, setSource] = useState<"manual" | "ai">("manual");
  const [mode, setMode] = useState<"edit" | "preview">("edit");
  const [relatedText, setRelatedText] = useState(initial.relatedSlugs.join(", "));
  const [instructions, setInstructions] = useState(feedback ? `Fix this user feedback:\n${feedback.text}` : "");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [pending, startTransition] = useTransition();

  // Small helpers that copy the state and change one part (React state must
  // be replaced, never changed in place).
  const update = (patch: Partial<LessonContent>) => setContent((current) => ({ ...current, ...patch }));
  const updateSection = (index: number, patch: Partial<Section>) =>
    update({ sections: content.sections.map((section, i) => (i === index ? { ...section, ...patch } : section)) });
  const updateMeme = (index: number, patch: Partial<Section["meme"]>) =>
    updateSection(index, { meme: { ...content.sections[index].meme, ...patch } });

  function publish() {
    setError("");
    startTransition(async () => {
      const result = await publishLessonEdit({ slug, content, source, feedbackId: feedback?.id });
      // On success the action redirects, so we only get here on an error.
      if (result?.error) setError(result.error);
    });
  }

  function regenerate() {
    setError("");
    setNotice("");
    startTransition(async () => {
      const result = await regenerateLessonDraft(slug, instructions);
      if ("error" in result) {
        setError(result.error);
        return;
      }
      setContent(result.draft);
      setRelatedText(result.draft.relatedSlugs.join(", "));
      setSource("ai");
      setMode("preview");
      setNotice("AI draft loaded. Check the preview, tweak it in Edit if needed, then publish. Nothing is saved yet.");
    });
  }

  return (
    <div className="space-y-6">
      <section className="liquid-glass space-y-3 rounded-3xl p-5" aria-labelledby="regen-heading">
        <h2 id="regen-heading" className="text-lg font-bold">
          🤖 Regenerate with AI
        </h2>
        <Textarea
          aria-label="Instructions for the AI"
          value={instructions}
          onChange={(event) => setInstructions(event.target.value)}
          rows={3}
          maxLength={2000}
          placeholder="e.g. Section 2 is wrong about X. Make the memes funnier."
          className="rounded-xl"
        />
        <div className="flex flex-wrap items-center gap-3">
          <Button type="button" variant="outline" onClick={regenerate} disabled={pending || !aiEnabled}>
            {pending ? "Working…" : "Write an AI draft"}
          </Button>
          {!aiEnabled && (
            <p className="text-sm text-muted-foreground">Needs LESSON_WRITER=claude. You can still edit by hand below.</p>
          )}
        </div>
      </section>

      <div role="group" aria-label="Editor mode" className="flex w-fit rounded-lg border p-0.5 text-sm">
        {(["edit", "preview"] as const).map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={mode === option}
            onClick={() => setMode(option)}
            className={cn("rounded-md px-4 py-1.5 font-medium capitalize", mode === option && "bg-muted")}
          >
            {option}
          </button>
        ))}
      </div>

      {notice && (
        <p role="status" className="rounded-xl bg-primary/10 px-4 py-3 text-sm font-medium text-primary">
          {notice}
        </p>
      )}

      {mode === "preview" ? (
        <div className="liquid-glass rounded-3xl p-6">
          <LessonPreview content={content} templates={templates} />
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-[1fr_14rem]">
            <Field label="Title" value={content.title} onChange={(title) => update({ title })} maxLength={80} />
            <div className="space-y-1.5">
              <Label htmlFor="lesson-category">Category</Label>
              <select
                id="lesson-category"
                value={content.category}
                onChange={(event) => update({ category: event.target.value as LessonContent["category"] })}
                className="h-10 w-full rounded-xl border bg-background px-3"
              >
                {LESSON_CATEGORIES.map((category) => (
                  <option key={category}>{category}</option>
                ))}
              </select>
            </div>
          </div>
          <Field label="TL;DR" value={content.tldr} onChange={(tldr) => update({ tldr })} maxLength={300} multiline />
          <Field label="Explain like I'm 5" value={content.eli5} onChange={(eli5) => update({ eli5 })} maxLength={900} multiline />

          {content.sections.map((section, index) => {
            const template = templates[section.meme.templateId];
            const options = pickable.some((t) => t.id === section.meme.templateId) || !template ? pickable : [template, ...pickable];
            return (
              <fieldset key={index} className="liquid-glass space-y-4 rounded-3xl p-5">
                <legend className="sr-only">Section {index + 1}</legend>
                <div className="flex items-center justify-between">
                  <p className="font-bold">Section {index + 1}</p>
                  {content.sections.length > 3 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => update({ sections: content.sections.filter((_, i) => i !== index) })}
                    >
                      Remove section
                    </Button>
                  )}
                </div>
                <Field label="Heading" value={section.heading} onChange={(heading) => updateSection(index, { heading })} maxLength={100} />
                <Field label="Text" value={section.body} onChange={(body) => updateSection(index, { body })} maxLength={1200} multiline />

                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-3">
                    <div className="space-y-1.5">
                      <Label htmlFor={`meme-${index}`}>Meme template</Label>
                      <select
                        id={`meme-${index}`}
                        value={section.meme.templateId}
                        onChange={(event) => updateMeme(index, { templateId: event.target.value, captions: {} })}
                        className="h-10 w-full rounded-xl border bg-background px-3"
                      >
                        {options.map((option) => (
                          <option key={option.id} value={option.id}>
                            {option.name}
                            {option.active ? "" : " (inactive)"}
                          </option>
                        ))}
                      </select>
                    </div>
                    {template?.captionSlots.map((slot) => (
                      <Field
                        key={slot.id}
                        label={`Caption: ${slot.label}`}
                        value={section.meme.captions[slot.id] ?? ""}
                        onChange={(text) => updateMeme(index, { captions: { ...section.meme.captions, [slot.id]: text } })}
                        maxLength={120}
                      />
                    ))}
                    <Field
                      label="Alt text (describe the finished meme)"
                      value={section.meme.alt}
                      onChange={(alt) => updateMeme(index, { alt })}
                      maxLength={400}
                      multiline
                    />
                  </div>
                  {template && <Meme template={template} captions={section.meme.captions} alt={section.meme.alt} />}
                </div>
              </fieldset>
            );
          })}
          {content.sections.length < 5 && pickable[0] && (
            <Button
              type="button"
              variant="outline"
              onClick={() =>
                update({
                  sections: [...content.sections, { heading: "", body: "", meme: { templateId: pickable[0].id, captions: {}, alt: "" } }],
                })
              }
            >
              + Add section
            </Button>
          )}

          <Field label="Real-world example" value={content.example} onChange={(example) => update({ example })} maxLength={1200} multiline />

          <fieldset className="space-y-3">
            <legend className="font-bold">Key terms (2–6)</legend>
            {content.keyTerms.map((keyTerm, index) => (
              <div key={index} className="grid gap-2 sm:grid-cols-[12rem_1fr_auto]">
                <Input
                  aria-label={`Term ${index + 1}`}
                  value={keyTerm.term}
                  maxLength={60}
                  onChange={(event) =>
                    update({ keyTerms: content.keyTerms.map((k, i) => (i === index ? { ...k, term: event.target.value } : k)) })
                  }
                />
                <Input
                  aria-label={`Meaning of term ${index + 1}`}
                  value={keyTerm.meaning}
                  maxLength={250}
                  onChange={(event) =>
                    update({ keyTerms: content.keyTerms.map((k, i) => (i === index ? { ...k, meaning: event.target.value } : k)) })
                  }
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={content.keyTerms.length <= 2}
                  onClick={() => update({ keyTerms: content.keyTerms.filter((_, i) => i !== index) })}
                >
                  Remove
                </Button>
              </div>
            ))}
            {content.keyTerms.length < 6 && (
              <Button type="button" variant="outline" size="sm" onClick={() => update({ keyTerms: [...content.keyTerms, { term: "", meaning: "" }] })}>
                + Add term
              </Button>
            )}
          </fieldset>

          <fieldset className="space-y-3">
            <legend className="font-bold">3 takeaways</legend>
            {content.takeaways.map((takeaway, index) => (
              <Input
                key={index}
                aria-label={`Takeaway ${index + 1}`}
                value={takeaway}
                maxLength={250}
                onChange={(event) => update({ takeaways: content.takeaways.map((t, i) => (i === index ? event.target.value : t)) })}
              />
            ))}
          </fieldset>

          <div className="space-y-1.5">
            <Label htmlFor="related">Related topics (comma separated)</Label>
            <Input
              id="related"
              value={relatedText}
              onChange={(event) => {
                setRelatedText(event.target.value);
                update({ relatedSlugs: event.target.value.split(",").map(toSlug).filter(Boolean).slice(0, 6) });
              }}
              placeholder="docker, kubernetes"
            />
          </div>
        </div>
      )}

      {error && (
        <p role="alert" className="rounded-xl bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive">
          {error}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <Button type="button" size="lg" className="h-11 rounded-xl px-6 text-base" onClick={publish} disabled={pending}>
          {pending ? "Working…" : "Publish"}
        </Button>
        <p className="text-sm text-muted-foreground">The current version is kept in History, so you can always roll back.</p>
      </div>
    </div>
  );
}

// A labelled input or textarea.
function Field({
  label,
  value,
  onChange,
  maxLength,
  multiline = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  maxLength: number;
  multiline?: boolean;
}) {
  const id = useId(); // a unique id per field, so each label points at its own input
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      {multiline ? (
        <Textarea id={id} value={value} maxLength={maxLength} rows={3} onChange={(event) => onChange(event.target.value)} className="rounded-xl" />
      ) : (
        <Input id={id} value={value} maxLength={maxLength} onChange={(event) => onChange(event.target.value)} className="rounded-xl" />
      )}
    </div>
  );
}
