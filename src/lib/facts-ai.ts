import "server-only";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import type { MemeTemplate } from "@/db/schema";
import { describeTemplatesForPrompt } from "@/lib/lessons/memes-for-lessons";
import { getClaudeClient, MODEL, toFriendlyError } from "@/lib/lessons/writers/claude";
import { LessonWriterError } from "@/lib/lessons/writers/types";

// Ask Claude for a few fresh "Did you know?" facts. They're saved as DRAFTS:
// nothing reaches users until an admin approves it (/admin/facts).

const factsSchema = z.object({
  facts: z.array(
    z.object({
      text: z.string(),
      templateId: z.string(),
      captions: z.array(z.object({ slot: z.string(), text: z.string() })),
      relatedSlug: z.string(),
    }),
  ),
});

export type DraftFact = { text: string; templateId: string; captions: Record<string, string>; relatedSlug: string | null };

export async function draftFactsWithClaude(
  templates: MemeTemplate[],
  lessons: { slug: string; title: string }[],
  existing: string[],
): Promise<DraftFact[]> {
  let response;
  try {
    response = await getClaudeClient().beta.messages.parse({
      model: MODEL,
      max_tokens: 8000,
      thinking: { type: "adaptive" },
      output_config: { effort: "medium", format: betaZodOutputFormat(factsSchema) },
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system: `You write short "Did you know?" tech facts for Memeory, a site that teaches tech with memes.
Rules:
- Each fact is 1-2 short sentences, surprising or fun, and TRUE. Only facts you are certain about; no made-up numbers or dates.
- Each fact is related to one of the site's lessons (relatedSlug = that lesson's slug).
- Pick a meme template that fits the fact and write a caption for each of its caption slots (max 8 words each). Captions on templates tagged "hindi" are in Hinglish; others in English.
- Don't repeat the existing facts.
Meme library (JSON): ${JSON.stringify(describeTemplatesForPrompt(templates))}`,
      messages: [
        {
          role: "user",
          content: `Write 5 new facts.\nLessons (JSON): ${JSON.stringify(lessons)}\nExisting facts (don't repeat): ${JSON.stringify(existing)}`,
        },
      ],
    });
  } catch (error) {
    throw toFriendlyError(error);
  }
  console.log(`[facts] drafted with ${response.usage.input_tokens} input + ${response.usage.output_tokens} output tokens`);

  if (response.stop_reason === "refusal") throw new LessonWriterError("The AI declined. Please try again.");
  if (!response.parsed_output) throw new LessonWriterError("The AI's answer couldn't be read. Please try again.");

  const slugs = new Set(lessons.map((lesson) => lesson.slug));
  return response.parsed_output.facts.map((fact) => ({
    text: fact.text.trim().slice(0, 300),
    templateId: fact.templateId,
    captions: Object.fromEntries(fact.captions.map((c) => [c.slot, c.text.slice(0, 120)])),
    relatedSlug: slugs.has(fact.relatedSlug) ? fact.relatedSlug : null,
  }));
}
