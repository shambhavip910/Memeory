// The kinds of feedback, and their labels. A tiny file with no imports, so
// both the database schema and the report form (in the browser) can use it.

export const FEEDBACK_CATEGORIES = ["wrong_info", "confusing", "meme_bad", "suggestion"] as const;
export type FeedbackCategory = (typeof FEEDBACK_CATEGORIES)[number];

export const FEEDBACK_LABELS: Record<FeedbackCategory, string> = {
  wrong_info: "❌ Wrong information",
  confusing: "😵 Confusing",
  meme_bad: "😐 Meme doesn't fit / not funny",
  suggestion: "💡 Suggestion",
};
