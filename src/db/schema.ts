import { bigint, boolean, date, index, integer, jsonb, pgTable, text, timestamp, unique, uuid } from "drizzle-orm/pg-core";
import { FEEDBACK_CATEGORIES } from "../lib/feedback-labels.ts";

// THE DATABASE SHAPE, written in TypeScript.
// After changing this file:
//   npm run db:generate   writes a SQL migration into /drizzle
//   npm run db:migrate    applies it to the database
//
// Naming: the TypeScript key is camelCase (emailVerified), the real column
// is snake_case (email_verified). Better Auth only ever sees the TypeScript keys.

// Shared timestamp columns. `$onUpdate` refreshes updated_at on every update.
const timestamps = {
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at")
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull(),
};

// ---------------------------------------------------------------------------
// Milestone 2 · Auth
// These 5 tables are the ones Better Auth expects. The table and field names
// must match what Better Auth asks for (user, session, account, verification,
// rateLimit). We only ADDED one field: `role`.
// ---------------------------------------------------------------------------

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").default(false).notNull(),
  image: text("image"),
  // "user" or "admin". Only an admin can open /admin.
  // New sign-ups are always "user"; see scripts/make-admin.mts.
  role: text("role", { enum: ["user", "admin"] }).default("user").notNull(),
  // Milestone 4: how many NEW lessons this user created today (max 10/day).
  // generationsDate says which day the count belongs to; a new day resets it.
  generationsToday: integer("generations_today").default(0).notNull(),
  generationsDate: date("generations_date"),
  // Milestone 8: when this user last saw a "Did you know?" fact (max 1 a day).
  lastFactShownAt: timestamp("last_fact_shown_at"),
  ...timestamps,
});

// One row per logged-in browser. The cookie holds the token; logging out
// deletes the row.
export const session = pgTable(
  "session",
  {
    id: text("id").primaryKey(),
    token: text("token").notNull().unique(),
    expiresAt: timestamp("expires_at").notNull(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    ...timestamps,
  },
  (table) => [index("session_user_id_idx").on(table.userId)],
);

// How a user logs in. For email + password, providerId is "credential" and
// `password` holds the HASHED password (never the real one). The OAuth token
// columns stay empty unless we add "Log in with GitHub" later.
export const account = pgTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    password: text("password"),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at"),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at"),
    scope: text("scope"),
    ...timestamps,
  },
  (table) => [index("account_user_id_idx").on(table.userId)],
);

// Short-lived tokens: email verification links and password reset links.
export const verification = pgTable(
  "verification",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at").notNull(),
    ...timestamps,
  },
  (table) => [index("verification_identifier_idx").on(table.identifier)],
);

// Counts recent requests per IP + path, so nobody can guess passwords by
// trying thousands of times. Kept in the database so the limit still works
// when the site runs on many servers.
export const rateLimit = pgTable("rate_limit", {
  id: text("id").primaryKey(),
  key: text("key").notNull().unique(),
  count: integer("count").notNull(),
  lastRequest: bigint("last_request", { mode: "number" }).notNull(),
});

// ---------------------------------------------------------------------------
// Milestone 3 · Meme library
// ---------------------------------------------------------------------------

// Where one caption goes on the image. Numbers are PERCENTAGES of the
// image's width/height, so captions stay in place at any screen size.
//   { id: "top", label: "Top text", x: 5, y: 3, w: 90, h: 22 }
export type CaptionSlot = {
  id: string; // short name the AI uses: "top", "bottom", "left", ...
  label: string; // shown to admins ("Top text")
  x: number; // left edge, % of image width
  y: number; // top edge, % of image height
  w: number; // width, % of image width
  h: number; // height, % of image height
};

// One meme template or cartoon in the library. The AI (Milestone 4) picks a
// template by its `id` and writes text for each caption slot.
export const memeTemplates = pgTable("meme_templates", {
  // A readable id made from the name ("robot-shrug"), so the AI and you can
  // recognise it. It never changes, even if the name does.
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  kind: text("kind", { enum: ["meme", "cartoon"] }).notNull(),
  imageUrl: text("image_url").notNull(),
  // Stored so the page can reserve the right space before the image loads.
  width: integer("width").notNull(),
  height: integer("height").notNull(),
  // Describes the picture itself, for screen readers ("A robot shrugging").
  altText: text("alt_text").notNull(),
  tags: text("tags").array().notNull().default([]),
  // When this meme fits. The AI reads this to choose well.
  usageHint: text("usage_hint").notNull(),
  // jsonb = a JSON value stored in a Postgres column. $type tells TypeScript its shape.
  captionSlots: jsonb("caption_slots").$type<CaptionSlot[]>().notNull(),
  sourceCredit: text("source_credit"),
  // Inactive templates stay in the database (old lessons still use them)
  // but the AI won't pick them for new lessons.
  active: boolean("active").default(true).notNull(),
  ...timestamps,
});

export type MemeTemplate = typeof memeTemplates.$inferSelect;

// ---------------------------------------------------------------------------
// Milestone 4 · Lessons
// ---------------------------------------------------------------------------

// One meme inside a lesson section: which template, the text for each of
// its caption slots, and alt text describing the finished meme.
export type LessonMeme = {
  templateId: string;
  captions: Record<string, string>; // slot id -> text, e.g. { top: "...", bottom: "..." }
  alt: string;
};

export type LessonSection = { heading: string; body: string; meme: LessonMeme };
export type KeyTerm = { term: string; meaning: string };

export const lessons = pgTable(
  "lessons",
  {
    // "react-hooks": also the URL, /learn/react-hooks. One lesson per slug,
    // so the same topic is never generated twice.
    slug: text("slug").primaryKey(),
    title: text("title").notNull(),
    category: text("category").notNull(), // one of LESSON_CATEGORIES (src/lib/lessons/content.ts)
    tldr: text("tldr").notNull(),
    eli5: text("eli5").notNull(),
    // Nested content is stored as JSON (jsonb): it's always read and saved
    // together with the lesson, never searched on its own.
    sections: jsonb("sections").$type<LessonSection[]>().notNull(),
    example: text("example").notNull(),
    keyTerms: jsonb("key_terms").$type<KeyTerm[]>().notNull(),
    takeaways: jsonb("takeaways").$type<string[]>().notNull(),
    relatedSlugs: text("related_slugs").array().notNull().default([]),
    status: text("status", { enum: ["published", "hidden"] }).default("published").notNull(),
    version: integer("version").default(1).notNull(),
    // Who wrote it: "claude-opus-5-5" (live AI), "starter" (the starter set,
    // written by Claude in advance) or "demo" (free placeholder writer).
    generatedBy: text("generated_by").notNull(),
    // The user who asked for it. If they delete their account, keep the lesson.
    createdBy: text("created_by").references(() => user.id, { onDelete: "set null" }),
    views: integer("views").default(0).notNull(),
    ...timestamps,
  },
  (table) => [index("lessons_category_idx").on(table.category), index("lessons_created_at_idx").on(table.createdAt)],
);

export type Lesson = typeof lessons.$inferSelect;

// ---------------------------------------------------------------------------
// Milestone 6 · Workspace (strictly private: every query filters by userId)
// ---------------------------------------------------------------------------

export const notes = pgTable(
  "notes",
  {
    id: uuid("id").primaryKey().defaultRandom(), // a random id, e.g. "3f1c…"
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }), // account deleted -> notes deleted
    title: text("title").notNull(),
    content: text("content").notNull().default(""), // markdown
    tags: text("tags").array().notNull().default([]),
    // Optional link to a lesson ("Save to workspace" sets it).
    lessonSlug: text("lesson_slug").references(() => lessons.slug, { onDelete: "set null" }),
    ...timestamps,
  },
  (table) => [index("notes_user_id_idx").on(table.userId)],
);

export type Note = typeof notes.$inferSelect;

// "Save this meme": which lesson, which section's meme.
export const savedMemes = pgTable(
  "saved_memes",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    lessonSlug: text("lesson_slug")
      .notNull()
      .references(() => lessons.slug, { onDelete: "cascade" }),
    sectionIndex: integer("section_index").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  // The same meme can only be saved once per user.
  (table) => [unique("saved_memes_unique").on(table.userId, table.lessonSlug, table.sectionIndex)],
);

// ---------------------------------------------------------------------------
// Milestone 7 · Feedback, lesson history, facts
// ---------------------------------------------------------------------------

// (The categories live in src/lib/feedback-labels.ts, so the browser can use them too.)

// "Report / suggest" on a lesson, or on one meme of it (sectionIndex set).
export const feedback = pgTable(
  "feedback",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    // Keep the report even if the reporter deletes their account.
    userId: text("user_id").references(() => user.id, { onDelete: "set null" }),
    targetType: text("target_type", { enum: ["lesson", "meme"] }).notNull(),
    lessonSlug: text("lesson_slug")
      .notNull()
      .references(() => lessons.slug, { onDelete: "cascade" }),
    sectionIndex: integer("section_index"), // which meme, for targetType "meme"
    category: text("category", { enum: FEEDBACK_CATEGORIES }).notNull(),
    message: text("message").notNull(),
    status: text("status", { enum: ["pending", "approved", "rejected"] }).default("pending").notNull(),
    adminNote: text("admin_note"),
    ...timestamps,
  },
  (table) => [index("feedback_status_idx").on(table.status), index("feedback_lesson_idx").on(table.lessonSlug)],
);

export type Feedback = typeof feedback.$inferSelect;

// The lesson's content, as stored in a previous version.
export type LessonVersionContent = Pick<
  Lesson,
  "title" | "category" | "tldr" | "eli5" | "sections" | "example" | "keyTerms" | "takeaways" | "relatedSlugs"
>;

// PREVIOUS versions of a lesson. The current version always lives in
// `lessons`; every time an admin publishes a change, the old content is
// copied here first, so it can be restored ("rollback").
export const lessonVersions = pgTable(
  "lesson_versions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    lessonSlug: text("lesson_slug")
      .notNull()
      .references(() => lessons.slug, { onDelete: "cascade" }),
    version: integer("version").notNull(),
    content: jsonb("content").$type<LessonVersionContent>().notNull(),
    generatedBy: text("generated_by").notNull(),
    // Who replaced this version (the admin who published the next one).
    replacedBy: text("replaced_by").references(() => user.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at").defaultNow().notNull(), // when it was replaced
  },
  (table) => [unique("lesson_versions_unique").on(table.lessonSlug, table.version)],
);

// "Did you know?" facts for the daily toast (Milestone 8). Admin-written
// facts start approved; AI-drafted ones start as "draft" until approved.
export const facts = pgTable("facts", {
  id: uuid("id").primaryKey().defaultRandom(),
  text: text("text").notNull(),
  templateId: text("template_id")
    .notNull()
    .references(() => memeTemplates.id),
  captions: jsonb("captions").$type<Record<string, string>>().notNull(),
  relatedSlug: text("related_slug").references(() => lessons.slug, { onDelete: "set null" }),
  status: text("status", { enum: ["draft", "approved"] }).default("draft").notNull(),
  ...timestamps,
});

export type Fact = typeof facts.$inferSelect;
