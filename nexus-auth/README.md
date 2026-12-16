# Nexus AI

Local development uses SQLite and does not require PostgreSQL or API keys. The
included `.env` has a generated auth secret; `.env.example` documents the
settings needed to recreate it.

From this directory, run:

1. `npm install`
2. `npx prisma generate`
3. `npx prisma db push`
4. `npm run dev`

Open http://localhost:3000. Signup and login work without API keys; chat uses a
local demo response until `ANTHROPIC_API_KEY` is configured. Password reset
links are printed in the development terminal unless `RESEND_API_KEY` is set.

Production: use HTTPS, set `RESEND_API_KEY`, and use Prisma migrations.

Production: HTTPS, set RESEND_API_KEY, use Prisma migrations.
