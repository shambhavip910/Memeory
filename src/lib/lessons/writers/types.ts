import type { MemeTemplate } from "@/db/schema";
import type { LessonContent } from "@/lib/lessons/content";

// A "lesson writer" turns a topic into a lesson. There are two:
//   demo.ts    free, no AI: a clearly labelled placeholder lesson
//   claude.ts  the real thing: Claude writes the lesson
// src/lib/lessons/writers/index.ts picks one based on LESSON_WRITER in .env.local.

export type WriterInput = {
  topic: string; // what the user typed, e.g. "react hooks"
  templates: MemeTemplate[]; // the active meme library to choose from
  // Admin "regenerate with feedback" (Milestone 7): improve this lesson
  // following these instructions, instead of writing from scratch.
  rewrite?: { current: LessonContent; instructions: string };
};

export type WriterResult =
  | { kind: "lesson"; lesson: LessonContent; writer: string }
  | { kind: "not_tech"; message: string }; // e.g. "pizza recipes"

// A problem the visitor should hear about in plain words.
export class LessonWriterError extends Error {}

export type LessonWriter = {
  name: string;
  write: (input: WriterInput) => Promise<WriterResult>;
};
