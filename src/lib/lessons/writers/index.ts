import "server-only";
import { claudeWriter } from "./claude";
import { demoWriter } from "./demo";

// Which writer makes new lessons? Set in .env.local:
//   LESSON_WRITER=demo     free placeholder lessons (the default)
//   LESSON_WRITER=claude   real lessons written by Claude (costs a little each)
// The default is "demo" so the site never spends money by accident.
export const lessonWriter = process.env.LESSON_WRITER === "claude" ? claudeWriter : demoWriter;

export const aiWriterEnabled = lessonWriter === claudeWriter;

export { LessonWriterError } from "./types";
