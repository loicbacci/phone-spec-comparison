# AGENTS.md — Phone Spec Comparison

Guidance for AI agents implementing this repo.

## Stack (do not change without user approval)

- Single package: `src/shared`, `src/server`, `src/client`
- Vite + Preact + `preact/compat` aliases for React-oriented libs
- Hono API, Drizzle + better-sqlite3, better-auth, TanStack Query
- Tailwind 4 + daisyUI 5 (read daisyUI skills before UI work)
- Docker one-service deploy

## Phase order

1. v0 scaffold → helpers/tests → auth → processors → phones → table → compare-lite
2. v0.5 variants (`resolvePhone` must be unit-tested)
3. v1 benchmarks + OR filters
4. v1.5 aggregate (all-or-nothing NA)
5. v1.75 compare Differences
6. v2 custom fields + profiles
7. v3 DataProvider + ManualPaste

**Stop after each phase when tests are green.** Do not start the next phase early.

## TDD

- Write failing tests first for new behavior
- Use `tests/fixtures/factories.ts` — never hand-roll 25 phone fields
- Zod schemas live in `src/shared/schema/` split by section, composed into create schemas

## Product locks

- All phone/chipset fields required except `image` and `notes`
- PPI computed, not stored
- Chipset vendor = Qualcomm/MediaTek/… (not Snapdragon as vendor)
- Benchmarks on chipsets only, not GPU entities
- Aggregate: NA if any suite benchmark missing
- Multi-benchmark filter: OR semantics
- Variants: inherit + sparse overrides; flat list default
- Cameras: raw text only, no filters

## Paths

- DB + images: `./data/` (gitignored)
- Migrations: `drizzle/`, run `npm run db:migrate` on start in Docker

## UI

- Phone form sections: Identity → Display → Memory → Battery → Connectivity → Cameras → Buy → Image
- IP rating: tap popover, not hover-only
- EU endurance label: "EU label endurance"
- One `PhoneImage` placeholder component
- Chipset select: vendor optgroups + filter input

## Do not

- Add workspaces/monorepo
- Make required fields optional without user request
- Implement scrapers in v0–v2
- Edit the plan file in `.cursor/plans/`
