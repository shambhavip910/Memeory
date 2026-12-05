import "server-only";
import type { LessonCategory } from "@/lib/lessons/content";
import type { LessonWriter } from "./types";

// THE FREE DEMO WRITER: no AI, no cost.
// It makes an honest placeholder lesson, so the whole flow (generate ->
// save -> lesson page) can be tried before any AI credentials exist.
// The lesson page shows a "Demo lesson" badge for these. When you switch
// LESSON_WRITER to "claude", anyone can turn a demo lesson into a real one.

// A rough guess at the category from words in the topic.
const CATEGORY_HINTS: [LessonCategory, RegExp][] = [
  ["DevOps & Cloud", /docker|kubernetes|k8s|cloud|aws|azure|gcp|devops|ci\/?cd|deploy|serverless|terraform/],
  ["Databases", /sql|database|postgres|mysql|mongo|redis|index|orm|nosql/],
  ["AI/ML", /\bai\b|machine learning|\bml\b|llm|neural|model|gpt|claude|embedding|prompt/],
  ["Security", /security|auth|jwt|oauth|encrypt|hash|xss|csrf|password|tls|https/],
  ["Networking", /dns|tcp|udp|\bip\b|network|http|router|cdn|websocket/],
  ["Git & Tools", /git|npm|vim|vscode|terminal|bash|shell|linux|regex/],
  ["Backend", /api|rest|graphql|server|backend|node|express|queue|cache|microservice/],
];

function guessCategory(topic: string): LessonCategory {
  const lower = topic.toLowerCase();
  return CATEGORY_HINTS.find(([, pattern]) => pattern.test(lower))?.[0] ?? "Web";
}

function titleCase(topic: string) {
  return topic.trim().replace(/\s+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

export const demoWriter: LessonWriter = {
  name: "demo",
  async write({ topic, templates }) {
    const name = titleCase(topic);
    // The demo captions below are top/bottom pairs, so use templates that
    // have exactly those two slots. Memes are double-checked later
    // (fixLessonMeme), so a missing id is fine.
    const topBottom = templates.filter((t) => t.captionSlots.map((slot) => slot.id).join() === "top,bottom");
    const pick = (i: number) => topBottom[i % Math.max(topBottom.length, 1)]?.id ?? "robot-shrug";

    return {
      kind: "lesson",
      writer: "demo",
      lesson: {
        title: name.slice(0, 80),
        category: guessCategory(topic),
        tldr: `A demo placeholder for "${name}". The real explanation appears once the AI writer is switched on.`,
        eli5: `Imagine ordering a pizza and getting a cardboard pizza-shaped sign that says "pizza coming soon". This lesson is that sign: it shows where the real lesson about ${name} will go.`,
        sections: [
          {
            heading: "What you'll learn here",
            body: `Memeory's free demo writer made this page without AI, so it can't explain ${name} yet. A real lesson covers what it is, why people use it, and how it works, each with a meme.`,
            meme: {
              templateId: pick(0),
              captions: { top: `Me: wants to learn ${name}`, bottom: "Demo mode: here's a placeholder" },
              alt: `A meme saying "Me: wants to learn ${name}" and "Demo mode: here's a placeholder".`,
            },
          },
          {
            heading: "Why it's a placeholder",
            body: "Writing a good lesson needs the AI writer, which costs a little per lesson. The demo writer is free, so you can try the whole site first.",
            meme: {
              templateId: pick(4),
              captions: { top: "Demo writer", bottom: "Free, but knows nothing" },
              alt: 'A meme saying "Demo writer: free, but knows nothing".',
            },
          },
          {
            heading: "How it becomes a real lesson",
            body: 'Set LESSON_WRITER="claude" and add Claude credentials. Then this page offers a "Write the real lesson" button, and the AI replaces this text.',
            meme: {
              templateId: pick(1),
              captions: { top: "Placeholder lesson", bottom: "Real lesson incoming" },
              alt: 'A meme saying "Placeholder lesson" and "Real lesson incoming".',
            },
          },
        ],
        example: `Once the AI writer is on, this spot shows a real-world example of ${name} in action.`,
        keyTerms: [
          { term: "Demo mode", meaning: "Memeory running without AI: free, with placeholder lessons." },
          { term: "LESSON_WRITER", meaning: 'The setting that picks the writer: "demo" or "claude".' },
        ],
        takeaways: [
          "This is a placeholder, not a real lesson.",
          "The real lesson appears when the AI writer is switched on.",
          "Starter lessons (Docker, JWT, DNS, ...) are already real. Try one!",
        ],
        relatedSlugs: ["docker", "how-dns-works", "jwt"],
      },
    };
  },
};
