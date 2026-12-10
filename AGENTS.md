# ItineriaPlan — Agent Guidelines

## Monorepo Boundaries

- **Package manager:** Bun workspaces (`apps/*`, `packages/*`).
- **`apps/landing`** (Astro SSG + React 19 + Tailwind v4): Public marketing site (**Persuade** mode). Preserve `HeroCarousel.tsx` as the visual north star.
- **`apps/studio`** (AdonisJS + Inertia React 19 + Tailwind v4 + shadcn/ui): Internal workspace (**Operate** mode), supports light and dark (`data-theme="dark"`).
- **`apps/extension`** (Chrome MV3 + WXT): Clipper extension.
- **`packages/brand` (`@itineriaplan/brand`)**: Single source of truth for brand CSS tokens (`tokens.css`) and UI brand mark (`icon.svg`).
- **Strict isolation:** Never share UI building blocks between `apps/landing` and `apps/studio`. Only tokens and brand mark assets belong in `@itineriaplan/brand`. Static favicons (`public/favicon.ico`, `public/favicon.svg`) stay in each app's `public/` directory.

## Design & Styling Rules

- Before any UI work, read `PRODUCT.md`, `DESIGN.md`, and `.agents/skills/impeccable/SKILL.md` (plus `.agents/skills/impeccable/reference/craft-floor.md` before editing).
- **Tokens only:** Never hardcode brand hex colors or cold Tailwind defaults (`gray-*`, `slate-*`, `blue-*`) where warm brand neutrals belong. Map semantic styles from `@itineriaplan/brand/tokens.css`.
- **Keep `apps/studio/inertia/css/app.css` minimal:** Only Tailwind v4 imports, `@itineriaplan/brand/tokens.css`, semantic variable mappings, and base rules. Do not reintroduce custom component CSS classes.

## Component Reuse & Accessibility (`apps/studio`)

- Always use primitives from `~/components/ui/` (`Button`, `Card`, `Badge`, `Input`, `Select`, `Dialog`, `DropdownMenu`, `Label`).
- Install/add new shadcn/ui primitives only when actually used; do not copy-paste repeated raw element class strings across pages (e.g., create a `~/components/ui/select.tsx` primitive instead of duplicating `<select>` classes).
- Use `~/i18n` (`getCopy()`, default locale `es`) for all Studio UI copy—do not hardcode static labels or mix languages in components/pages.
- Use `ConfirmDeleteDialog` (`~/components/confirm_delete_dialog`) for destructive delete confirmations across Studio.
- Always pair `<Label htmlFor="...">` with a matching `id` on its control (prefix IDs with item IDs inside `.map()` loops).
- Always render `<DialogDescription>` or pass `aria-describedby={undefined}` on Radix `DialogContent`.
- When placing an Inertia `<Form>` inside a Radix `DropdownMenuItem`, use `asChild` with `onSelect={(e) => e.preventDefault()}` and close the menu in `onSuccess`.
- Keep build-only packages (`tailwindcss`, `@tailwindcss/vite`, etc.) in `devDependencies`.

## Required Verification

Run the checks relevant to the workspace(s) you touched before finishing:

- `bun run lint`
- `bun run typecheck`
- `bun run test:studio`
- `bun run build:landing`
- `bun run build:studio`
