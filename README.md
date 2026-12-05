# Memeory

Learn any tech topic through bite-sized lessons where every idea comes with a meme.

## Run it locally

You need Node.js and Docker (OrbStack works).

```bash
npm install
npm run db:up    # PostgreSQL (port 5433) + Mailpit in Docker
npm run dev      # http://localhost:3000
```

- Database check: http://localhost:3000/api/health
- Emails the app sends (verification, password reset): http://localhost:8025
- Make an account admin: `npm run make-admin -- you@example.com`
- Load the starter cartoons and the 12 starter lessons: `npm run db:seed`
- Import the popular meme templates (English + Hindi): `npm run memes:import`
- Read a lesson: http://localhost:3000/learn/docker
- Meme library (admins): http://localhost:3000/admin/memes

The first time, copy `.env.example` to `.env.local`, fill in `BETTER_AUTH_SECRET` (`openssl rand -base64 32`), then run `npm run db:migrate`, `npm run memes:import` and `npm run db:seed`.

New lessons are written by a free demo writer (placeholders) until you set `LESSON_WRITER=claude` in `.env.local` and sign in with `ant auth login` (or set `ANTHROPIC_API_KEY`). See learnings.txt, Milestone 4.

## Where things are explained

- `learnings.txt`: what every file does and the Next.js concepts behind it, milestone by milestone.
- `docs/spec.md`: the full V1 spec.
