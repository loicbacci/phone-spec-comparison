> **Disclaimer:** This project was created with substantial assistance from AI coding tools. Review, test, and verify behavior before relying on it for important decisions.

# Phone Spec Comparison

Personal LAN/Tailscale web app to catalog phones, chipsets, benchmarks, variants, and compare specs side-by-side.

## Stack

- Vite + Preact + TypeScript
- Hono API + SQLite (Drizzle)
- better-auth (invite code registration)
- Tailwind CSS 4 + daisyUI 5
- Docker

## Quick start

```bash
npm run env:generate   # create .env with random secrets
# or: cp .env.example .env

npm install
npm run db:migrate
npm run dev
```

Open http://localhost:5173 (dev) — API proxied at `/api`.

### Docker

```bash
docker compose up --build
```

App: http://localhost:3000 — data persisted in `./data`.

## Environment

| Variable | Description |
|----------|-------------|
| `PORT` | Server port (default 3000) |
| `BETTER_AUTH_SECRET` | Auth secret |
| `BETTER_AUTH_URL` | Public URL of the app |
| `REGISTRATION_CODE` | Required to create an account |
| `DATABASE_PATH` | SQLite file path |

## Tests

```bash
npm test              # unit + integration (25 tests)
npm run test:unit
npm run test:integration
npx playwright install chromium   # first time only
npm run test:e2e
npm run test:screenshots
```

For local dev, set `BETTER_AUTH_URL=http://localhost:5173` (Vite proxy origin) so auth cookies work.

## Phases

- **v0:** Phones + chipsets, sectioned forms, table, compare-lite
- **v0.5:** Variants
- **v1:** Benchmarks + OR filters
- **v1.5:** Aggregate score
- **v1.75:** Compare polish
- **v2:** Custom fields + profiles
- **v3:** Data import providers

See `AGENTS.md` for implementer rules.
