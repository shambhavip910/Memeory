# Memeory — V1 build spec

> Owner's spec, saved verbatim except where noted. Decisions made during the build (Drizzle, ports, theme, effects) are in `CLAUDE.md`.

## What we're building
Memeory is a website that teaches any tech topic in short, simple language with memes
and cartoons, so it's fun to read and easy to remember. Users pick or search a topic
(e.g. "Docker", "JWT", "How DNS works") and get a bite-sized lesson where each idea
comes with a meme. Logged-in users get a private workspace for notes and saved memes.
Users can report problems or suggest improvements; I (the admin) approve changes.

## How to work with me
- I'm learning Next.js. Build ONE milestone at a time (see "Build order"), explain what
  each new file does and why in a root file named learnings.txt.
- Prefer simple, readable code over clever abstractions. Add short comments wherever a
  Next.js concept appears (Server Components, Server Actions, Route Handlers, middleware).

## Tech stack
- Next.js (latest, App Router) + TypeScript
- Tailwind CSS + shadcn/ui, sonner for toasts
- PostgreSQL *(changed from MongoDB + Mongoose)*
- Auth.js (NextAuth): email + password, email verification via Nodemailer
- AI: official Anthropic TypeScript SDK (@anthropic-ai/sdk), model "claude-opus-5-5",
  called only on the server
- Images: meme templates and cartoons in /public/memes for V1 (Cloudflare R2 for storage)

## V1 features

### 1. Auth
- Sign up, verify email, log in, log out, forgot password.
- Roles: "user" and "admin". Protect /admin with middleware.
- Anyone can read lessons. Saving notes/memes and sending feedback require login.

### 2. Browse & search topics
- Home page: search bar, categories (Web, Backend, Databases, DevOps & Cloud, AI/ML,
  Security, Networking, Git & Tools), popular topics, recently added.
- Search shows live suggestions from existing topics (debounced).
- If a searched topic doesn't exist: generate it with AI, save it, then show it.
  Show a fun meme loading state while it generates.
- Normalize names to a slug to avoid duplicates ("React Hooks" -> react-hooks).
- Politely reject non-tech topics with a meme.
- Only logged-in users can trigger new generations; limit to 10 new topics/user/day.

### 3. Lesson page (/learn/[slug])
Each lesson contains:
- Title + one-line TL;DR
- "Explain like I'm 5" analogy
- 3–5 short sections (2–4 sentences each), each with a meme or cartoon
- A real-world example
- Key terms (term + one-line meaning)
- 3 key takeaways
- "AI-generated" badge + last-updated date
- Buttons: "Save to workspace", "Report / suggest" (on the lesson AND on each meme),
  related topics
Whole lesson should be a 3–5 minute read.

### 4. Memes
- Meme library managed by admin. Each item: image, kind ("meme" = real meme template,
  "cartoon"), tags, a usage hint (when this meme fits, so the AI picks well), caption
  slots (top/bottom or custom positions), source credit, active flag.
- The AI picks a template from the library by ID and writes the captions. The app
  renders captions on top of the image with CSS. No AI image generation in V1.
- Every meme has alt text.

### 5. Personal workspace (/workspace)
- Notes: create, edit, delete, markdown with preview, tags, search.
- A note can link to a lesson. "Save to workspace" on a lesson creates a note
  pre-filled with its TL;DR and takeaways.
- Saved memes collection.
- Strictly private to each user.

### 6. Feedback & admin approval
- "Report / suggest" form on any lesson or meme: category (wrong info, confusing,
  meme doesn't fit / not funny, suggestion) + message. Saved as "pending".
- Admin dashboard (/admin):
  - Feedback queue: view, approve or reject, add an admin note.
  - Fix a lesson by editing it manually OR regenerating it with the feedback as extra
    instructions. Preview before publishing. Keep previous versions for rollback.
  - Meme library: upload, tag, edit, deactivate.
  - "Did you know?" facts: review and approve (see 7).
  - Simple stats: users, lessons, pending feedback.

### 7. "Did you know?" welcome toast
- When a user logs in, or returns on a new day, show a good-looking toast/card:
  a short tech fact + a meme or cartoon + a "Learn more" link to a related lesson.
- Max once per day per user (store lastFactShownAt). Dismissible, never blocks the page.
- Logged-out visitors: once per day using localStorage.
- Facts come from a DB pool. AI can draft facts; they go live only after admin approval.

## Data models
*(Written for Mongoose originally; implemented as PostgreSQL tables with Drizzle.)*
- User: name, email, passwordHash, emailVerified, role, lastFactShownAt,
  dailyGenerationCount, timestamps
- Lesson: slug (unique), title, category, tldr, eli5,
  sections[{ heading, body, meme: { templateId, captions[], alt } }],
  example, keyTerms[{ term, meaning }], takeaways[], relatedSlugs[],
  status (published | hidden), version, previousVersions[], createdBy, views, timestamps
- MemeTemplate: name, imageUrl, kind (meme | cartoon), tags[], usageHint,
  captionSlots[], sourceCredit, active
- Note: userId, title, content (markdown), tags[], lessonSlug?, timestamps
- SavedMeme: userId, lessonSlug, sectionIndex, createdAt
- Feedback: userId, targetType (lesson | meme), lessonSlug, sectionIndex?, category,
  message, status (pending | approved | rejected), adminNote, timestamps
- Fact: text, templateId, captions[], relatedSlug, status (draft | approved), timestamps

## AI lesson generation
- Server-only (Server Action or Route Handler). The API key never reaches the client.
- Use structured outputs (output_config.format with a JSON schema matching the Lesson
  shape) so the response is always valid JSON; also validate with Zod before saving.
- Include the active meme templates (id, name, usageHint, number of caption slots) in
  the prompt so the model only picks real template IDs.
- Check stop_reason (handle "refusal") and API errors gracefully; enable the
  server-side refusal fallback.
- Generate each topic once and store it. Everyone else reads it from the DB.
- Writing rules for the lesson prompt: simple words, short sentences, one idea per
  section, an everyday analogy, technically accurate, friendly Gen-Z humor, no
  offensive/political/NSFW jokes, and each meme must actually explain its section's point.
- Credentials: locally "ant auth login" (the zero-arg client picks it up) or
  ANTHROPIC_API_KEY; in production ANTHROPIC_API_KEY as a server env variable.

## Design & vibe
- Playful but clean: bold headings, rounded cards, soft shadows, one fun accent
  color, dark mode.
- Mobile-first; memes go full width on mobile.
- Fun empty/loading/error states ("no notes yet", "cooking your lesson...", 404) with memes.
- Accessible: alt text, keyboard navigation, good contrast.
- Effects chosen from the owner's list: Sunset scroll, Follow text, Book flip, Liquid glass,
  and Flashlight mode for dark mode.

## NOT in V1 (save for V2)
Quizzes, streaks, spaced repetition, shareable lesson cards / OG images, user-made
memes, upvotes, comments, AI-generated images, multiple languages.

## Build order (stop after each one for my review)
1. Project setup, Tailwind + shadcn/ui, database connection, base layout
2. Auth + roles + middleware
3. Meme library (admin upload) + <Meme /> component
4. AI lesson generation + lesson page
5. Home page, browse & search
6. Workspace (notes + saved memes)
7. Feedback + admin dashboard
8. "Did you know?" welcome toast
9. Polish: loading/empty/error states, SEO metadata, mobile check

## V1 is done when
A new user can sign up, search "Docker", get a meme lesson, save a note from it,
report a meme, and see a "Did you know?" toast the next day, and I can approve that
report from /admin.
