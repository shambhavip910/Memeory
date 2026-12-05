import "server-only";
import type { LessonMeme, MemeTemplate } from "@/db/schema";

// Checks a meme chosen by a writer (AI or demo) against the real library and
// repairs small mistakes, so a lesson never points at a meme that doesn't
// exist or at caption slots the template doesn't have.

export function fixLessonMeme(meme: LessonMeme, templates: MemeTemplate[], usedIds: Set<string>): LessonMeme {
  const template = templates.find((t) => t.id === meme.templateId) ?? pickFallbackTemplate(templates, usedIds);
  usedIds.add(template.id);

  const texts = Object.values(meme.captions).filter((text) => text.trim());
  const captions: Record<string, string> = {};
  template.captionSlots.forEach((slot, index) => {
    // Use the text written for this slot id; if the writer used other
    // slot names, fall back to the texts in order.
    captions[slot.id] = (meme.captions[slot.id] ?? texts[index] ?? "").trim();
  });

  return { templateId: template.id, captions, alt: meme.alt.trim() };
}

// Prefer a template this lesson hasn't used yet, for variety.
function pickFallbackTemplate(templates: MemeTemplate[], usedIds: Set<string>) {
  return templates.find((t) => !usedIds.has(t.id)) ?? templates[0];
}

// What the AI sees about each template: just enough to choose well.
export function describeTemplatesForPrompt(templates: MemeTemplate[]) {
  return templates.map((t) => ({
    id: t.id,
    name: t.name,
    kind: t.kind,
    tags: t.tags,
    whenToUse: t.usageHint,
    picture: t.altText,
    captionSlots: t.captionSlots.map((slot) => ({ slot: slot.id, where: slot.label })),
  }));
}
