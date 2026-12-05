import { bigint, boolean, index, integer, jsonb, pgTable, text, timestamp } from "drizzle-orm/pg-core";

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
// Coming in later milestones:
//   M4  lessons, lesson_versions
//   M6  notes, saved_memes
//   M7  feedback
//   M8  facts
// ---------------------------------------------------------------------------
