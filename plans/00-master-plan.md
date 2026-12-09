# ItineriaPlan — Master Architecture & Implementation Plan

**Status:** Approved  
**Last Updated:** 2026-12-01 (Updated Studio/Backend stack to AdonisJS + Inertia React)  
**Supersedes:** `01-monorepo-and-web-app-draft.md`, `02-automations-and-infra-draft.md`

---

## Architecture Updates

### 2026-12-01 — Adopt AdonisJS + Inertia (React) for Studio & Backend
- **Change:** Replace the split `apps/api` (Node + Hono + Drizzle) and `apps/studio` (standalone React SPA + React Router + Zustand) with a single full-stack **AdonisJS** application in `apps/studio` (consolidating `apps/api` into `apps/studio` when Phase 3 is scaffolded), using **Lucid ORM** (PostgreSQL), **Ace CLI**, **VineJS** (alongside `packages/schemas` Zod for shared edge/extension contracts), **`@adonisjs/drive`** (Cloudflare R2 publishing), and **`@adonisjs/inertia` + React 19**. JSON `/api/*` and SSE endpoints remain in the same AdonisJS app for `apps/extension` and `/automations`.
- **Motivations:**
  1. **Rails-like velocity, zero CRUD boilerplate:** Convention-over-configuration, ActiveRecord-style ORM (`Lucid`), built-in migrations, CLI generators (`node ace make:*`), validation, and storage avoid manually wiring Hono + Drizzle + REST fetchers + Zustand CRUD stores.
  2. **Shared TypeScript monorepo intact:** Unlike adding Ruby on Rails (which would introduce a second language/toolchain and duplicate contracts), AdonisJS + Inertia + React stays 100% TypeScript inside Bun workspaces, directly importing `packages/map-core` and `packages/schemas` via `workspace:*`.
  3. **Edge isolation preserved:** `apps/landing` and `apps/client` (Cloudflare Pages + R2 JSON snapshots) remain fully decoupled from the home server.
  4. **Single-origin fit:** `apps/studio` and `apps/api` already targeted a single origin (`studio.itineriaplan.com`); Inertia serves Studio React views directly from AdonisJS controllers without a separate SPA build/API client layer.

---

## 1. System Overview & Hosting Boundaries

The platform is split along **uptime and security boundaries**: everything clients or public visitors touch runs on **Cloudflare's global edge (99.99% uptime, $0/mo free tier)** with zero dependency on the home server; everything internal runs on the **Ubuntu home server** behind **Cloudflare Tunnel + Zero Trust Access**.

| Surface | App | Domain | Hosting | Auth |
| --- | --- | --- | --- | --- |
| Public Marketing | `apps/landing` (Astro SSG) | `itineriaplan.com` | Cloudflare Pages | Public |
| Client Itinerary + Map | `apps/client` (React SPA + CF Function) | `trip.itineriaplan.com` | Cloudflare Pages + R2 | Trip access code |
| Internal Studio & API | `apps/studio` (AdonisJS + Inertia React + Postgres) | `studio.itineriaplan.com` (UI + `/api/*`) | Ubuntu Home Server (`cloudflared`) | Cloudflare Access (Google allowlist + Service Token) |
| Clipper Extension | `apps/extension` (Chrome MV3 + WXT) | Local Chrome (Unpacked → Private CWS) | Operator's Chrome | API Key + CF Service Token |

### Core Architectural Principle: Publish Snapshot to Edge
When an itinerary is finalized or updated in Studio, clicking **Publish** writes one self-contained, immutable JSON snapshot (`trips/<code-hash>.json`)—with all map coordinates, `placeId`s, days, stays, and costs already resolved—to **Cloudflare R2**. If the home server loses power or internet, both `itineriaplan.com` and `trip.itineriaplan.com` stay 100% online.

---

## 2. Monorepo Structure (Bun Workspaces)

Use **Bun workspaces** (`"workspaces": ["apps/*", "packages/*"]`) for fast installs and unified scripts. No Turborepo/Nx until build times justify it.

```text
ItineriaPlan/
├── package.json                  # root Bun workspaces & convenience scripts
├── AGENTS.md                     # repo & /automations contract rules for agy
├── plans/                        # architecture & phase plans
├── apps/
│   ├── landing/                  # Astro SSG marketing site (moved from current root)
│   ├── client/                   # Client-facing React SPA + CF Pages Function (GET /api/trip/:code)
│   ├── studio/                   # AdonisJS + Inertia React + Lucid/Postgres + /automations runner + Publish-to-R2 (consolidates apps/api)
│   └── extension/                # Chrome MV3 Side Panel extension (WXT + React + Tailwind v4)
├── packages/
│   ├── schemas/                  # Shared Zod schemas & TS types (Trip, TripItem, ItemCheck, MapPoint, Snapshot)
│   └── map-core/                 # Shared RouteMap, MapPointCard, googleMapsUrlParser, shareCodec
├── automations/                  # Git-versioned TS automation scripts (auto-discovered by apps/studio)
└── infra/                        # Ubuntu home server Docker Compose, cloudflared, backup scripts
```

**Why two separate web apps (`apps/client` vs. `apps/studio`):**
- Independent deployment targets (Cloudflare Pages vs. Ubuntu home server).
- Zero internal Studio/automation/noVNC code ever shipped in the public client bundle.
- Shared types and map rendering stay DRY via `packages/schemas` and `packages/map-core`.

---

## 3. Component Breakdown

### 3.1 `apps/landing` (Public Marketing Site)
- Move existing Astro site (`src/`, `public/`, `astro.config.mjs`) into `apps/landing`.
- Remove `ItineraryPage.astro`, `ItineraryPortal.tsx`, `/itinerary`, and `/es/itinerary`; replace portal CTAs with links to `https://trip.itineriaplan.com`.
- Deploy statically to Cloudflare Pages.

### 3.2 `apps/client` (Client-Facing Itinerary & Map Portal)
- **Stack:** Vite + React 19 + Tailwind v4 + Lucide + `@vis.gl/react-google-maps`.
- **Delivery:** Static SPA on Cloudflare Pages + ~25-line Cloudflare Pages Function (`GET /api/trip/:code`) reading `trips/<code-hash>.json` from **Cloudflare R2** (with rate limiting and non-sequential access codes, e.g., `ITN-4829-X9K2`).
- **Offline & Failure Resilience:**
  - Cache fetched trip JSON in `localStorage` so trips remain readable offline (subway/airplane/roaming).
  - Wrap the Google Map in an error boundary; always render the day-by-day list and one-tap **"Open in Google Maps"** deep links (`lat,lng` + `placeId`) even if the embedded map fails to load.
  - Restrict the client Google Maps API key by HTTP Referrer (`trip.itineriaplan.com/*`) with billing alerts.
  - Store curated fields & custom/licensed cover images on R2 (respecting Google Maps Platform ToS on Places data caching; live Places photos treated as optional enhancement with clean fallback).
- **Read-Only by Design:** Clients never mutate state from the portal (approvals and itinerary adjustments happen live over video call). `apps/client` only ever performs read-only `GET /api/trip/:code` requests—zero write endpoints on the public edge.

### 3.3 `apps/studio` (Full-Stack AdonisJS Studio, API & Automations Orchestrator)
> Consolidates the previously separate `apps/studio` and `apps/api` into one full-stack AdonisJS app (single origin behind `cloudflared`).

- **Runtime & Backend Stack:** **Node >= 26** (per root `package.json`, avoiding Bun+Playwright IPC edge cases while Bun manages monorepo workspaces) + **AdonisJS** + **Lucid ORM** (PostgreSQL + Ace migrations/generators) + **VineJS** + **`@adonisjs/drive`** (S3-compatible R2 upload).
- **Frontend Stack:** **`@adonisjs/inertia`** + **Vite + React 19 + Tailwind v4** (controllers pass typed props directly to React pages without internal CRUD REST boilerplate; uses `packages/schemas` and `packages/map-core` via `workspace:*`).
- **Inertia Feature Areas (`inertia/features/`):**
  1. **`trips/`**: Trip & itinerary CRUD, day-by-day editor, cost summary, **Publish to Edge** button, staleness & cancellation-deadline badges.
  2. **`map-planner/`**: Clean migration of `~/repos/map-integration-test`:
     - Break the 2,174-line `App.tsx` into focused store + toolbar/sidebar/map/modal components.
     - Parameterize `placesHydrator.ts` and `RouteMap` (remove hardcoded Paris constants and Spanish-only strings).
     - Lift `googleMapsUrlParser.ts`, `shareCodec.ts`, and `useAutocompleteSuggestions.ts` into `packages/map-core`.
     - Add `bun test` unit tests for `googleMapsUrlParser`, `shareCodec`, and the SSRF allowlist.
  3. **`recheck/`**: Idempotent re-verification dashboard showing `quotedPrice` vs. latest `item_check` (`Same`, `+$45`, `Sold out`, `Needs manual`), direct deep booking links, "Open all tabs", and "Run batch re-check".
  4. **`automations/`**: Schema-driven catalog auto-rendered from Zod JSON Schemas (`<SchemaForm />`), live SSE run log viewer, and human-in-the-loop checkpoint UI (embedded noVNC iframe or data-approval form + **Continue** button).
- **JSON API & Orchestrator Responsibilities (same AdonisJS app):**
  - `POST /api/resolve-maps-url` (SSRF-safe short Google Maps URL expander migrated from `map-integration-test/server.ts`).
  - Authenticated `/api/*` endpoints consumed by `apps/extension` (clipping drafts & `item_checks` logging, validated against `packages/schemas`).
  - `POST /api/trips/:id/publish` — builds validated `PublishedTripSnapshot` and uploads to Cloudflare R2 via `@adonisjs/drive` / S3-compatible API.
  - **Automations Engine:**
    - Dynamically scans `/automations/*.ts`, exports metadata + `z.toJSONSchema(inputSchema)` (Zod v4 built-in), validates inputs on execution.
    - Streams run logs and `ctx.waitForHuman` checkpoints over **SSE** (`GET /api/runs/:id/events`); resumes via `POST /api/runs/:id/resume`.
    - Enforces a **1-active-browser-session mutex/queue** for Playwright + noVNC checkpoints to prevent RAM/display collisions.
    - Provides `ctx.storage` backed by PostgreSQL (structured state & run history) + local disk volumes (persistent browser profiles & generated PDFs/images).

### 3.4 `apps/extension` (Private Chrome Clipper)
- **Distribution:** Start with **Load Unpacked** (`$0`, instant iteration); upgrade to **Chrome Web Store Private / Unlisted** (`$5` one-time) when stable for silent auto-updates.
- **Stack:** Manifest V3 + **WXT** + React 19 + Tailwind v4 + `packages/schemas`.
- **UX (Chrome Side Panel):**
  - Stays open across page navigations (unlike popups).
  - **URL-Aware Curated Registry (`extractors/registry.ts`):** Matches tab URL (including SPA `history.pushState` updates) to `stage: 'details' | 'pricing' | 'full'`:
    - `details` (Page 1): Captures hotel info, room, address, deep URL into a `chrome.storage.session` draft.
    - `pricing` (Page 2 / Checkout): Merges base price, taxes/fees, total, and cancellation deadline into the active draft (displaying the draft's hotel name to prevent accidental cross-hotel merges).
    - `full` / `generic`: 1-step capture (with JSON-LD `schema.org/Hotel` + OpenGraph fallback for unknown sites).
  - **Re-Check Mode:** Detects when a visited URL matches an existing `trip_item`, diffs live price against `quotedPrice`, and logs an idempotent `item_check` in 1 click.
  - Background Service Worker sends authenticated `POST`s to `studio.itineriaplan.com/api/*` (avoids third-party page CORS).

### 3.5 Data Model Highlights (PostgreSQL)
- **`trips`**: `id`, `code`, `title`, `locale`, `currency`, `destinationCenter`, `status`, `publishedAt`, `createdAt`.
- **`trip_items`**: `id`, `tripId`, `dayIndex`, `category` (`hotel | attraction | restaurant | curiosity | transfer`), `name`, `sourceUrl`, `checkIn`, `checkOut`, `guests`, `quotedPrice`, `currency`, `roomType`, `cancellationDeadline`, `lat`, `lng`, `placeId`, `routeOrder`, `notes`.
- **`item_checks`** (append-only, idempotent): `id`, `itemId`, `checkedAt`, `source` (`extension | automation | manual`), `status` (`available | price_changed | sold_out | needs_manual | error`), `livePrice`, `taxesAndFees`, `delta`, `notes`.
- **`automation_runs`**: `id`, `automationId`, `status`, `inputJson`, `checkpointJson`, `outputJson`, `startedAt`, `finishedAt`.

---

## 4. Self-Hosted Server Configuration (`infra/`)

### Primary: Ubuntu Home Server (Recommended)
1. **OS & BIOS:**
   - Ubuntu Server LTS + Docker Engine + Docker Compose plugin.
   - BIOS setting: **Restore on AC Power Loss → Power On** (automatic boot after power outage).
   - Unattended security updates enabled; SSH key-only auth (or Tailscale for admin SSH).
2. **Docker Compose Stack (`infra/docker-compose.yml`):**
   - **`studio`**: AdonisJS (Node >= 26) + compiled Inertia/Vite React assets (`restart: unless-stopped`).
   - **`postgres`**: PostgreSQL 16 with persistent named volume (`restart: unless-stopped`).
   - **`playwright-novnc`**: Dedicated container running Playwright + Xvfb (`:99`) + x11vnc + websockify/noVNC with mounted persistent profile volume `/data/browser-profiles` (`restart: unless-stopped`, memory limit configured).
   - **`cloudflared`**: Outbound Cloudflare Tunnel connector—**zero inbound ports opened on home router** (`restart: unless-stopped`).
3. **Cloudflare Zero Trust (Security):**
   - Route `studio.itineriaplan.com` → `cloudflared` → `studio` (and internal noVNC path).
   - Protect `studio.itineriaplan.com` with a **Cloudflare Access** policy allowing:
     - Authorized Google accounts (browser sessions for you & your wife).
     - A Cloudflare Access **Service Token** (`CF-Access-Client-Id` / `CF-Access-Client-Secret`) for `apps/extension`.
4. **Automated Backups (`infra/backup-postgres.sh`):**
   - Daily cron / systemd timer running `pg_dump | gzip` and uploading encrypted/compressed dumps to a private **Cloudflare R2** bucket (with 30-day retention lifecycle rule).

### Cloud Escape Hatch (If Needed Later)
- Move the exact same `infra/docker-compose.yml` to a **Vultr / Hetzner VPS (4 GB RAM NVMe, ~$10–$18/mo)** with zero application code changes.

---

## 5. CI/CD & Per-App Deployments (GitHub Actions)

Each deployable app has its own path-filtered workflow in `.github/workflows/` triggered on push to `main`, so changing one app never redeploys unrelated apps.

| Workflow | Path Triggers | Target & Mechanism |
| --- | --- | --- |
| `deploy-landing.yml` | `apps/landing/**` | Builds Astro SSG (`bun run --filter landing build`) → deploys to Cloudflare Pages via `cloudflare/wrangler-action`. |
| `deploy-client.yml` | `apps/client/**`, `packages/schemas/**`, `packages/map-core/**` | Typechecks, tests `map-core`, builds Vite SPA + CF Function → deploys to Cloudflare Pages (`trip.itineriaplan.com`). |
| `deploy-home-server.yml` | `apps/studio/**`, `packages/**`, `automations/**`, `infra/**` | Runs typecheck/tests, builds `studio` AdonisJS + Inertia image, and updates `docker compose` on the Ubuntu home server via a **self-hosted GitHub Actions runner** (outbound-only to GitHub—keeps zero inbound ports open on the home router). |
| `build-extension.yml` | `apps/extension/**`, `packages/schemas/**` | Typechecks + builds MV3 bundle → uploads `.zip` workflow artifact (for Load Unpacked; later optional Chrome Web Store Private upload). |

**Required GitHub Secrets (added progressively per phase):**
- Phase 1: `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`.
- Phase 2+: R2 bucket/API credentials (stored on the home server `.env`, not needed in client builds).

---

## 6. Phased Execution Roadmap

### Phase 1 — Monorepo Skeleton, Landing Migration & First CI/CD Pipeline
- Convert root repo to Bun workspaces (`apps/*`, `packages/*`).
- Create full folder skeleton (`apps/client`, `apps/studio`, `apps/api`, `apps/extension`, `packages/schemas`, `packages/map-core`, `automations`, `infra`) with `.gitkeep` placeholders.
- Move the existing Astro site into `apps/landing` and verify `bun run --filter landing build` + lint + typecheck.
- Add `.github/workflows/deploy-landing.yml` to deploy `apps/landing` to Cloudflare Pages on push to `main`.

### Phase 2 — Shared Packages & Edge Client Portal (`apps/client`)
- Implement `packages/schemas` and `packages/map-core` (with `bun test` unit tests for URL parser & share codec).
- Detach `ItineraryPortal` from `apps/landing` into `apps/client` (strictly read-only + `RouteMap` + offline `localStorage` cache + CF Pages Function reading from R2).
- Update `apps/landing` portal links to `https://trip.itineriaplan.com` and remove the old Astro itinerary routes.
- Add `.github/workflows/deploy-client.yml` and deploy `apps/client` to Cloudflare Pages.

### Phase 3 — Full-Stack AdonisJS Studio & Map Planner Migration
- Consolidate `apps/api` into `apps/studio` (remove unused `apps/api` placeholder) and scaffold **AdonisJS + `@adonisjs/inertia` (React 19) + Lucid/PostgreSQL + `@adonisjs/drive`**.
- Implement Lucid migrations/models (`trips`, `trip_items`, `item_checks`, `automation_runs`), `POST /api/resolve-maps-url`, and `POST /api/trips/:id/publish` to R2.
- Migrate `map-integration-test` into `inertia/features/map-planner/` (parameterized destination/i18n, reusing `packages/map-core`).
- Build `inertia/features/trips/` editor + **Publish to Edge** end-to-end flow.

### Phase 4 — Ubuntu Home Server & Automated Deployment
- Create `infra/docker-compose.yml`, `cloudflared` tunnel config, Cloudflare Access policies (Google allowlist + Service Token), and nightly `pg_dump` → R2 backup script.
- Register the self-hosted GitHub Actions runner on the Ubuntu server and add `.github/workflows/deploy-home-server.yml`.
- Verify `studio.itineriaplan.com` end-to-end.

### Phase 5 — Chrome Extension Clipper & Assisted Re-Checks
- Scaffold `apps/extension` (WXT + Side Panel + URL-aware `extractors/registry.ts` + 2-step draft/merge).
- Add `.github/workflows/build-extension.yml`.
- Add first curated extractors (Expedia TAAP details/checkout, Booking, Google Maps, generic JSON-LD).
- Build `features/recheck/` dashboard in Studio + 1-click `item_checks` logging from the extension.

### Phase 6 — Schema-Driven `/automations` & Human-in-the-Loop Runner
- Write `AGENTS.md` automation contract and `defineAutomation` helper.
- Add `/automations` auto-discovery, Zod v4 `z.toJSONSchema()`, `<SchemaForm />`, SSE + `POST /resume` orchestration.
- Add `playwright-novnc` container to `infra/docker-compose.yml` with persistent profiles and 1-session browser mutex.
- Implement first batch automation (`/automations/recheck-trip.ts`) feeding the existing `item_checks` table.
