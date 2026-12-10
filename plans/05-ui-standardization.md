# Action Plan: UI Standardization (`packages/brand`, Landing Polish, Studio Tailwind + shadcn)

**Status:** Phases A–D completed; Phase E ready for execution  
**Branch:** `feat/ui-standardization` (created from `main`)  
**Date:** 2026-12-09  
**Context files:** [`AGENTS.md`](../AGENTS.md), [`PRODUCT.md`](../PRODUCT.md), [`DESIGN.md`](../DESIGN.md), [`plans/user-feedback.txt`](user-feedback.txt)  
**Installed Skill:** `.agents/skills/impeccable` (`pbakaus/impeccable`)

---

## 1. Completed Work (Phases A–D)

- Branch `feat/ui-standardization` created; `impeccable`, `PRODUCT.md`, `DESIGN.md`, and `AGENTS.md` committed.
- **Phase A:** `@itineriaplan/brand` created (`tokens.css`, `icon.svg`) and wired into `apps/landing` and `apps/studio`.
- **Phase B:** `apps/landing` lower sections polished with alternating tonal surfaces.
- **Phase C & D:** `apps/studio` migrated to Tailwind v4 + shadcn/ui, `Projects` feature removed (DB migrations/schema preserved), root `/` redirected to `/captures`, desktop sidebar + mobile bottom nav + `ui/select.tsx` + initial `/captures` filters added.

---

## 2. Architecture Decisions (Locked)

- **No shared UI building blocks** between `apps/landing` (marketing/Astro) and `apps/studio` (app/AdonisJS+Inertia).
- **Shared package (`packages/brand` -> `@itineriaplan/brand`):**
  - Zero-build Bun workspace package.
  - Owns unified CSS tokens (`tokens.css` with light + dark variables, typography, radii) and shared UI brand mark (`icon.svg` / `BrandMark`).
  - Static favicons (`public/favicon.ico`, `public/favicon.svg`) remain in each app's `public/` directory (not automated).
- **Studio styling migration:**
  - Migrate `apps/studio` to **Tailwind CSS v4** (`@tailwindcss/vite`) + **shadcn/ui** (`~/components/ui`, `~/lib/utils`).
  - Install **only** the shadcn primitives actually used in Studio (no unused catalog components).
  - Replace legacy rules in `apps/studio/inertia/css/app.css` completely so Tailwind Preflight and custom CSS never fight; keep `app.css` minimal (Tailwind import + `@itineriaplan/brand` token import + `@theme` / shadcn CSS variable mapping).
- **Impeccable usage:**
  - Read `.agents/skills/impeccable/SKILL.md` and `.agents/skills/impeccable/reference/craft-floor.md` before making UI edits.
  - Treat `apps/landing` in **Persuade** mode and `apps/studio` in **Operate** mode.
  - Preserve `apps/landing/src/components/landing/HeroCarousel.tsx` as the visual north star.

---

## 3. Execution Steps for Next Agent

### Phase A — Create `packages/brand` (`@itineriaplan/brand`)

1. Create `packages/brand/package.json`:
   - `"name": "@itineriaplan/brand"`, `"private": true`, `"type": "module"`.
   - Export `./tokens.css` and `./icon.svg` (and optionally a tiny framework-agnostic SVG or `BrandMark` if clean for both Astro React and Inertia React).
2. Create `packages/brand/tokens.css`:
   - Consolidate the warm cream (`#f4f1de`), forest green (`#306349` / `#3c7357`), charcoal (`#2c2f33`), amber (`#d97706`), typography stacks, and radii from `apps/landing/src/styles/global.css` and `apps/studio/inertia/css/app.css` (both `:root` light and `:root[data-theme='dark']`).
3. Move/copy canonical `icon.svg` into `packages/brand/assets/icon.svg` and update `apps/landing/src/components/landing/BrandIcon.tsx` and `apps/studio/inertia/components/logo.tsx` to import it from `@itineriaplan/brand` (keep `public/favicon.ico` and `public/favicon.svg` untouched in each app).
4. Add `"@itineriaplan/brand": "workspace:*"` to `apps/landing/package.json` and `apps/studio/package.json`, then run `bun install`.
5. Update `apps/landing/src/styles/global.css` to import `@itineriaplan/brand/tokens.css` and map Tailwind `@theme` variables to those tokens (removing duplicated hex literals).
6. Verify: `bun run typecheck:landing && bun run lint:landing && bun run build:landing`.

---

### Phase B — Polish `apps/landing` Below the Hero (Using `impeccable`)

**Goal:** Bring every section below `HeroCarousel.tsx` up to the same editorial polish, visual rhythm, contrast, and cohesion as the hero, without regressing `HeroCarousel.tsx`.

1. Inspect rendered landing page (desktop + mobile) and review each section:
   - `Navbar.tsx` (solid background after leaving hero, logo click to top)
   - `HowItWorks.astro`
   - `DestinationsGrid.astro` & `DestinationCard.tsx`
   - `QuoteSection.astro`
   - `ReviewsCarousel.tsx`
   - `ContactSection.astro`
   - `Footer.astro`
   - Check [`plans/user-feedback.txt`](user-feedback.txt) for any quick visual/layout fixes that fit this UI pass (avoid scope-creeping into multipage routing or backend forms unless explicitly requested).
2. Apply `impeccable` playbooks (`layout`, `typeset`, `polish`, `audit`) to fix spacing rhythm, section transitions, typography hierarchy, card contrast, and responsive behavior using the `@itineriaplan/brand` tokens.
3. Verify both `en` (`/`) and `es` (`/es`) routes render cleanly with `bun run lint:landing && bun run typecheck:landing && bun run build:landing`.

---

### Phase C — Setup Tailwind CSS v4 + shadcn/ui in `apps/studio`

1. Install Tailwind CSS v4 in `apps/studio`:
   - `tailwindcss`, `@tailwindcss/vite`, `clsx`, `tailwind-merge`, `class-variance-authority`, and `tw-animate-css` (if needed by shadcn).
   - Register `tailwindcss()` plugin in `apps/studio/vite.config.ts`.
2. Configure shadcn/ui for `apps/studio`:
   - Create `apps/studio/components.json` pointing to `~/components/ui` and `~/lib/utils` (matching existing `~/` -> `inertia/` alias in `vite.config.ts` and `inertia/tsconfig.json`).
   - Create `apps/studio/inertia/lib/utils.ts` (`cn` helper).
   - Map shadcn semantic tokens (`--background`, `--foreground`, `--card`, `--primary`, `--secondary`, `--muted`, `--accent`, `--destructive`, `--border`, `--input`, `--ring`, `--radius`) directly to `@itineriaplan/brand/tokens.css` variables for both light and dark (`:root[data-theme='dark']`) modes.
3. Add only the shadcn primitives needed by existing Studio views (expected set: `button`, `card`, `badge`, `input`, `label`, `textarea`, `dialog`, `dropdown-menu`, `separator`, `tabs` — verify against actual components in `apps/studio/inertia/components/` and `apps/studio/inertia/pages/` before adding).

---

### Phase D — Migrate & Style `apps/studio` (Using `impeccable` Operate Mode)

**Goal:** Eliminate the colorless-canvas feel by giving Studio warm tonal layering, clear forest-green accents, sharp hierarchy, and consistent shadcn components while removing legacy `app.css`.

1. Migrate layouts & shared components first:
   - `inertia/layouts/app.tsx`, `auth.tsx`, `marketing.tsx`
   - `inertia/components/project_shell.tsx`, `page.tsx`, `nav_link.tsx`, `logo.tsx`, `theme_toggle.tsx`, `modal.tsx`, `delete_project_modal.tsx`, `action_menu.tsx`, `flash_toasts.tsx`
2. Migrate pages:
   - `inertia/pages/dashboard.tsx`
   - `inertia/pages/auth/login.tsx`
   - `inertia/pages/projects/` (`index.tsx`, `show.tsx`, `preview.tsx`, `proposal_show.tsx`, `travelers.tsx`)
   - `inertia/pages/captures/` (`index.tsx`, `show.tsx`)
   - `inertia/pages/errors/` (`not_found.tsx`, `server_error.tsx`)
3. Remove all dead legacy rules from `apps/studio/inertia/css/app.css` so only Tailwind v4 import, `@itineriaplan/brand/tokens.css`, `@theme` mapping, and minimal base rules remain.
4. Run `impeccable` (`colorize`, `polish`, `audit`) in **Operate** mode across light and dark themes to verify contrast, focus states, empty states, and responsive layout.
5. Verify: `bun run lint:studio && bun run typecheck:studio && bun run test:studio && bun run build:studio`.

---

### Phase E — Post-Review Improvements (`apps/studio`)

Execute these 4 items on `feat/ui-standardization`, following [`AGENTS.md`](../AGENTS.md):

#### E.1 — Reusable `ConfirmDeleteDialog`
1. Re-install `@radix-ui/react-dialog` in `apps/studio` and create a minimal `apps/studio/inertia/components/ui/dialog.tsx` exporting only the primitives used (`Dialog`, `DialogContent`, `DialogHeader`, `DialogFooter`, `DialogTitle`, `DialogDescription`).
2. Create `apps/studio/inertia/components/confirm_delete_dialog.tsx`:
   - Reusable confirmation modal for destructive deletes across Studio (`open`, `onOpenChange`, `title`, `description`, `confirmLabel`, `cancelLabel`, `processing`, `onConfirm`).
   - Always render `<DialogDescription>` inside `<DialogContent>` (no Radix accessibility warnings).
   - Destructive confirm button uses `Button` (`variant="destructive"`) and disables while `processing`.
3. Wire `ConfirmDeleteDialog` into:
   - `apps/studio/inertia/pages/captures/index.tsx` (both desktop trash button and mobile `ActionMenu` delete item — store `deletingCapture` in state instead of submitting directly).
   - `apps/studio/inertia/pages/captures/show.tsx` (if a delete action exists or is triggered there).

#### E.2 — Server-Side Search, Filters & Pagination for `/captures`
1. Update `apps/studio/app/controllers/captures_controller.ts` (`index`):
   - Read query params: `q` (trimmed string), `provider`, `status`, `page` (positive integer, default `1`).
   - Filter in PostgreSQL via Lucid (`whereILike` on `page_title` OR `source_url` for `q`; `where('provider', ...)` and `where('status', ...)` when not `'ALL'`/empty).
   - Paginate with `.paginate(page, 20)` (fixed page size; clamp invalid `page < 1` to `1`).
   - Return `{ captures: { data, meta: { total, perPage, currentPage, lastPage } }, filters: { q, provider, status } }`.
2. Update `apps/studio/inertia/pages/captures/index.tsx`:
   - Replace client-side `useMemo` filtering with server-driven Inertia visits (`router.get('/captures', params, { preserveState: true, replace: true })`).
   - Debounce text search (`~300ms`), trigger immediately on `provider`/`status` select changes, and reset `page` to `1` whenever filters change.
   - Render compact Previous / Next pagination controls (`Page X of Y`) when `meta.lastPage > 1`, preserving active filter params.
3. Add functional tests in `apps/studio/tests/functional/extension_captures.spec.ts` verifying `q` search, `provider`/`status` filtering, and `page=2` pagination.

#### E.3 — Centralized Static Strings / i18n Foundation (`apps/studio`)
1. Mirror `apps/landing/src/i18n/translations.ts` with a zero-dependency TypeScript dictionary (do **not** install `i18next` or heavy i18n libraries):
   - Create `apps/studio/inertia/i18n/es.ts` with typed sections (`common`, `nav`, `auth`, `dashboard`, `captures`, `errors`, `confirmDelete`).
   - Create `apps/studio/inertia/i18n/index.ts` exporting `DEFAULT_LOCALE = 'es'`, `type Locale = 'es'`, `type StudioCopy = typeof es`, and a helper `getCopy(locale: Locale = DEFAULT_LOCALE)` (trivial to add `'en'` later with compile-time key parity).
2. Migrate all hardcoded UI strings across `apps/studio/inertia/` (`layouts/`, `components/`, `pages/`, `lib/captures.ts`) to read from `~/i18n`, fixing mixed English strings like `"Log out"` -> `"Cerrar sesión"`.
3. Keep `apps/studio/inertia/pages/dashboard.tsx` as a placeholder (only migrate its static strings to `~/i18n`).
4. Update [`AGENTS.md`](../AGENTS.md) with two short bullets under Studio conventions: use `~/i18n` for all UI copy (default `es`) and `ConfirmDeleteDialog` for destructive deletes.

---

## 4. Final Verification Checklist

- [ ] `bun run lint` passes across workspace.
- [ ] `bun run typecheck` passes across workspace.
- [ ] `bun run build:landing` and `bun run build:studio` succeed.
- [ ] `bun run test:studio` passes (including new `/captures` search, filter, and pagination tests).
- [ ] `apps/landing` hero untouched in quality; lower sections visually cohesive in `en` and `es`.
- [ ] `apps/studio` has working light + dark modes, cohesive warm cream/forest/charcoal palette, zero fighting legacy CSS in `app.css`.
- [ ] Deleting a capture in `/captures` requires confirmation via `ConfirmDeleteDialog` (desktop and mobile).
- [ ] `/captures` search, filters, and pagination run in PostgreSQL (not capped at 50 in memory).
- [ ] All static UI strings in `apps/studio/inertia/` live in `apps/studio/inertia/i18n/es.ts` (zero mixed-language labels).
- [ ] Single source of truth for brand tokens and UI brand mark in `packages/brand`.

---

## 5. Notes & Risks for the Executing Agent

- **PR size:** If the diff becomes large, consider landing Phase A + B first (`packages/brand` + `apps/landing`), then Phase C + D (`apps/studio`) in a follow-up PR.
- **Impeccable binary launcher:** `.agents/skills/impeccable/scripts/impeccable` downloads a binary on first run (flagged by Socket/Snyk automated scanners on install). If you prefer not to run the binary, `SKILL.md` explicitly supports reading `PRODUCT.md`, `DESIGN.md`, and `.agents/skills/impeccable/reference/*.md` directly without running the launcher.
- **`apps/extension`:** Out of scope for this branch unless needed; do not break `typecheck:extension` or `test:extension`.
