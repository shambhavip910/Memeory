@AGENTS.md

# Memeory

Tech lessons explained with memes. Full V1 spec (features, data models, build order): `docs/spec.md`.

## Working agreement (from the owner)

- The owner is learning Next.js. Build ONE milestone at a time, in the spec's build order, and stop for review after each.
- After each milestone, append a section to `learnings.txt`: what each new file does and why, plus the Next.js concepts involved. Plain words; the reader is a Next.js beginner.
- Simple, readable code over clever abstractions. Short comments wherever a Next.js concept appears (Server/Client Components, Server Actions, Route Handlers, proxy, caching).

## Decisions that differ from or extend the spec

- Database: PostgreSQL with Drizzle ORM (the spec's "Mongoose models" are implemented as Postgres tables). Local DB is `docker-compose.yml`, port 5433. Schema in `src/db/schema.ts`; migrations in `drizzle/` via `npm run db:generate` / `db:migrate`. Nested lesson content (sections, key terms, takeaways) is planned as `jsonb`; previous versions as their own table.
- Next.js 16.5 with Cache Components + Partial Prefetching on: request-time data needs `<Suspense>`, `connection()`, or `"use cache"`. Middleware is `proxy.ts` in Next 16.
- Palette (owner's choice): light = original hot pink on warm white + pastel sunset sky (no sun circle). Dark = takeUforward "Zenkai" style: flat #070709 page, #13161b cards, #1f2023 borders, #fcfcfd text, blue #327cf6 (`--primary`), buttons on `--primary-strong` #2468d8 for contrast. No gradients or purple in dark mode.
- Dark mode is custom (`src/lib/theme.ts`, `src/hooks/use-theme.ts`), not next-themes.
- shadcn/ui preset `base-nova` (Base UI primitives); `cn` comes from the `cn` package.
- Visual effects live in `src/app/effects.css`: Sunset scroll (light mode), Flashlight (dark mode), `liquid-glass` utility, Follow text (hero). Book flip is planned for the lesson page (M4). Effects are decorative only: aria-hidden, behind content, reduced-motion aware.
- Memes (M3): table `meme_templates` (readable slug `id` the AI picks by; `captionSlots` jsonb in % of the image; `active` = AI may use it; never deleted). `<Meme />` (`src/components/meme.tsx`) draws captions over the template with CSS (Anton font, `.meme-caption`). Starter cartoons are original SVGs in `/public/memes`, loaded by `npm run db:seed`. Popular blank templates (13 English + 10 Hindi, owner's choice, from imgflip) are listed in `scripts/meme-templates.json` (links + caption slots only) and imported by `npm run memes:import` through `storage.ts` (git-ignored `public/uploads/` locally, R2 in prod), with source credits. Captions: English, Hinglish on templates tagged `hindi`. Never commit those images to the public repo. Uploads: `src/lib/storage.ts` → Cloudflare R2 when `R2_*` env vars are set, else `public/uploads/` in dev only (refused in production). Upload checks: PNG/JPG/WebP/GIF by file bytes (no SVG uploads), ≤4 MB. Reads go through `src/lib/memes.ts`; `getActiveMemeTemplates` is `"use cache"` + `cacheTag("memes")`, and admin actions call `updateTag("memes")`.
- Auth: Better Auth (owner chose it over the spec's Auth.js). Config `src/lib/auth.ts`, DAL `src/lib/session.ts` (getCurrentUser / requireUser / requireAdmin), forms use Server Actions in `src/app/(auth)/actions.ts`. Role = `user.role` column ("user" | "admin", `input: false`); promote with `npm run make-admin -- <email>`. `src/proxy.ts` guards `/admin` and pages re-check with requireAdmin. Local email goes to Mailpit (http://localhost:8025).
- AI (M4): `@anthropic-ai/sdk`, model `claude-opus-5-5`, server-only. Lesson writers in `src/lib/lessons/writers/`: `demo` (free placeholder, default) or `claude`, picked by env `LESSON_WRITER`. Claude writer uses `beta.messages.parse` + `betaZodOutputFormat` (no length limits in that schema; `lessonContentSchema` in `src/lib/lessons/content.ts` checks them after), adaptive thinking, effort medium, server-side refusal fallback. Flow in `src/lib/lessons/generate.ts` (10/user/day via atomic SQL on `user.generations_today`, site cap `MAX_NEW_LESSONS_PER_DAY`, demo lessons replaceable by real ones). Reads in `src/lib/lessons/queries.ts` (`"use cache"`, tags `lessons` + `lesson-<slug>`).
- Lessons: `lessons` table (jsonb sections/key_terms/takeaways), `generated_by` = model id | "starter" | "demo". 12 starter lessons in `scripts/starter-lessons.json`, loaded by `npm run db:seed` (validated with the same Zod schema). Lesson page `/learn/[slug]` with the book flip (`lesson-book.tsx`, CSS in effects.css); `/learn/start?topic=` is a Route Handler that redirects to the slug.
