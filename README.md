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
- Load the starter cartoons into the meme library: `npm run db:seed`
- Meme library (admins): http://localhost:3000/admin/memes

The first time, copy `.env.example` to `.env.local`, fill in `BETTER_AUTH_SECRET` (`openssl rand -base64 32`), then run `npm run db:migrate` and `npm run db:seed`.

## Where things are explained

- `learnings.txt`: what every file does and the Next.js concepts behind it, milestone by milestone.
- `docs/spec.md`: the full V1 spec.
