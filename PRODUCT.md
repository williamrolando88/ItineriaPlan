# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Travelers (public visitors on `apps/landing`):** People looking for bespoke, handcrafted travel itineraries who want to explore curated destinations and request a tailored quote.
- **Trip Designers / Operators (internal users on `apps/studio`):** Travel planners who capture lodging/activity pages via Chrome extension, organize trips/proposals/stages, and publish itineraries to clients.

## Product Purpose

ItineriaPlan is a bespoke travel itinerary planning platform split across two primary web surfaces:
- `apps/landing` (`itineriaplan.com`): Public marketing site (Astro SSG + React 19 + Tailwind CSS v4) that communicates editorial travel craft and converts visitors into quote inquiries.
- `apps/studio` (`studio.itineriaplan.com`): Internal full-stack workspace (AdonisJS + Inertia React 19 + PostgreSQL) for managing projects, proposals, travelers, and HTML page captures.

## Positioning

Bespoke, human-designed travel itineraries backed by an internal studio workflow that publishes fast, self-contained edge snapshots—combining editorial warmth on the marketing side with focused operational clarity in the internal workspace.

## Operating Context

- Monorepo managed with Bun workspaces (`apps/*`, `packages/*`).
- `apps/landing` supports English (`en`) and Spanish (`es`) locales (`apps/landing/src/i18n/translations.ts`).
- `apps/studio` runs behind Cloudflare Tunnel + Zero Trust Access and supports light and dark themes (`data-theme="dark"`).
- `apps/extension` (Chrome MV3 clipper) captures pages into Studio (`/captures`).

## Capabilities and Constraints

- Marketing (`apps/landing`) and operational workspace (`apps/studio`) must **not** share UI building blocks; they only share brand tokens and brand mark assets via `packages/brand`.
- Static favicons (`public/favicon.ico`, `public/favicon.svg`) remain in each app's `public/` directory.
- `apps/studio` is migrating from its custom `inertia/css/app.css` to Tailwind CSS v4 + shadcn/ui (installing only primitives actually used).
- `apps/landing`'s existing `HeroCarousel` is the visual north star and must be preserved.

## Brand Commitments

- **Name:** ItineriaPlan (`ITINERIA` wordmark in Studio).
- **Core Palette:** Warm cream paper (`#f4f1de`), forest green brand (`#306349` / hover `#3c7357`), and deep charcoal ink (`#2c2f33`), with amber star accent (`#d97706`).
- **Brand Mark:** `icon.svg` (to be centralized in `packages/brand`).

## Evidence on Hand

- Visual reference: `apps/landing/src/components/landing/HeroCarousel.tsx` and `apps/landing/src/styles/global.css`.
- Existing Studio theme tokens (light + dark): `apps/studio/inertia/css/app.css`.
- User feedback notes for landing improvements: `plans/user-feedback.txt`.

## Product Principles

1. **One brand, two modes:** `apps/landing` operates in *Persuade* mode (editorial, expressive, inviting); `apps/studio` operates in *Operate* mode (scannable, restrained, high-clarity workspace with purposeful color).
2. **Preserve what already works:** Keep the landing hero's visual authority and align surrounding sections to it rather than inventing a second aesthetic.
3. **Single source of truth for brand:** Color tokens and brand mark SVG live in `packages/brand` so apps never drift.
4. **Minimal dependencies:** Add only the shadcn/ui primitives Studio genuinely uses; eliminate legacy CSS duplication rather than layering systems.
