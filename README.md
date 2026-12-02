# ItineriaPlan

Monorepo for **ItineriaPlan**, a bespoke travel itinerary planning platform (marketing site, client itinerary portal, internal studio, API, and Chrome clipper extension).

> Currently in **Phase 1**: `apps/landing` is active; remaining workspaces contain `.gitkeep` placeholders (see `plans/00-master-plan.md`).

## Prerequisites

- [Bun](https://bun.sh/) (`>= 1.4`)
- [Node.js](https://nodejs.org/) (`>= 26`, used by Astro / ESLint CLIs)

## Quick Start

```sh
bun install
bun run dev:landing
```

The landing site runs at `http://localhost:4321`.

## Root Scripts

| Command | Description |
| :--- | :--- |
| `bun run dev:landing` | Start Astro dev server for `apps/landing` |
| `bun run build:landing` | Build static output to `apps/landing/dist/` |
| `bun run preview:landing` | Preview the production build locally |
| `bun run lint` | Run ESLint across `apps/landing` |
| `bun run typecheck` | Run `astro check` across `apps/landing` |

## Repository Structure

```text
apps/
  landing/      # Astro SSG marketing site (active)
  client/       # Client itinerary portal (planned)
  studio/       # Internal trip designer workspace (planned)
  api/          # Backend & automations orchestrator (planned)
  extension/    # Chrome clipper extension (planned)
packages/
  schemas/      # Shared Zod schemas & types (planned)
  map-core/     # Shared map components & parsers (planned)
automations/    # Automation scripts (planned)
infra/          # Home server Docker & backup config (planned)
plans/          # Architecture roadmap & feedback notes
```
