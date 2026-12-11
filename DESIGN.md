---
name: ItineriaPlan
description: Warm editorial travel brand — cream paper, forest green, charcoal ink
colors:
  surface: "#f4f1de"
  surface-elevated: "#eae6cf"
  card-light: "#fbf9ee"
  ink: "#2c2f33"
  ink-secondary: "#43474c"
  ink-muted: "#656a70"
  ink-subtle: "#8b9094"
  ink-inverse: "#f4f1de"
  brand: "#306349"
  brand-hover: "#3c7357"
  brand-accent: "#58816e"
  star: "#d97706"
  border-light: "#e5e1cc"
  border-strong-light: "#d6d1b8"
  field-light: "#ffffff"
  dark-surface: "#121714"
  dark-card: "#19201c"
  dark-ink: "#f4f1de"
  dark-ink-secondary: "#d7d4c3"
  dark-ink-muted: "#98a29c"
  dark-ink-subtle: "#6b756f"
  dark-brand: "#58816e"
  dark-brand-hover: "#6d9884"
  dark-brand-accent: "#7ea894"
  dark-border: "#242e28"
  dark-border-strong: "#313f37"
  dark-field: "#141a17"
typography:
  display:
    fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif"
    fontSize: "4.5rem"
    fontWeight: 900
    lineHeight: 0.94
    letterSpacing: "-0.055em"
  eyebrow:
    fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif"
    fontSize: "0.625rem"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "0.14em"
  body:
    fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.55
    letterSpacing: "0em"
  mono-tag:
    fontFamily: "ui-monospace, SFMono-Regular, Menlo, Consolas, 'Liberation Mono', monospace"
    fontSize: "0.6875rem"
    fontWeight: 500
    lineHeight: 1.2
    letterSpacing: "0.09em"
rounded:
  sm: "6px"
  md: "8px"
  lg: "14px"
  pill: "9999px"
components:
  badge-brand:
    backgroundColor: "{colors.brand}"
    textColor: "{colors.ink-inverse}"
    rounded: "{rounded.sm}"
    padding: "4px 10px"
  button-primary:
    backgroundColor: "{colors.brand}"
    textColor: "{colors.ink-inverse}"
    rounded: "{rounded.md}"
    padding: "0 15px"
    height: "38px"
  button-primary-hover:
    backgroundColor: "{colors.brand-hover}"
---

## Overview

ItineriaPlan's visual identity is anchored by the existing landing hero (`apps/landing/src/components/landing/HeroCarousel.tsx`): warm cream paper surfaces (`#f4f1de`), deep forest green brand actions (`#306349`), and high-contrast charcoal typography (`#2c2f33`).

- **`apps/landing` (Persuade mode):** Full-bleed photography, bold tightly-tracked display headlines, crisp forest-green accent badges, and warm tonal cream sections with generous breathing room.
- **`apps/studio` (Operate mode):** Same cream/forest/charcoal DNA translated into an operational workspace with light and dark themes, clear visual hierarchy, tonal surface separation, and purposeful green accents rather than a flat monochromatic canvas.

## Colors

- **Primary Brand:** Forest green (`#306349`, hover `#3c7357`) for primary actions, active indicators, and key badges. In dark mode (Studio), lift accent text/links to `#58816e` / `#7ea894` for contrast while keeping solid buttons grounded in `#306349`.
- **Warm Neutrals (Light):** Cream paper canvas (`#f4f1de`), lifted card surface (`#fbf9ee` in Studio, `#eae6cf` for elevated tonal bands in Landing), warm hairlines (`#e5e1cc` / `#d6d1b8`), charcoal ink (`#2c2f33`) with stepped muted ink (`#43474c`, `#656a70`, `#8b9094`).
- **Forest-Tinted Neutrals (Dark — Studio):** Deep pine-charcoal canvas (`#121714`), card surface (`#19201c`), borders (`#242e28` / `#313f37`), warm cream ink (`#f4f1de`).
- **Semantic Accent:** Amber (`#d97706`) reserved for review ratings / stars.

## Typography

- **Display (`landing` hero & section headers):** Heavy weight (`font-black` / `700–900`), tight leading (`0.94–1.05`), negative tracking (`-0.055em` on hero, `-0.025em` on section headings).
- **Eyebrows & Tags:** Small uppercase (`10px–11px`), wide tracking (`0.09em–0.18em`), paired with short horizontal hairlines or solid brand pills.
- **Body:** Clean sans-serif (`15px–16px`, `1.55` line-height), charcoal at 75–100% opacity for effortless reading on cream.
- **Technical / Metadata (`studio`):** Monospace (`--mono`) for tags, IDs, counts, and timestamps.

## Layout

- **Landing:** Full-bleed `100svh` hero followed by rhythmic alternating tonal bands (`surface` / `surface-elevated`) with consistent horizontal container padding (`px-6 md:px-8 lg:px-10`) and clear section spacing.
- **Studio:** Structured app shell (sidebar/header + main workspace) using Tailwind v4 spacing scale and shadcn/ui layout primitives; prioritize scannability, consistent padding, and clear visual grouping for lists, detail views, and captures.

## Elevation & Depth

- Flat, tonal layering over heavy drop shadows. Separate surfaces via warm cream tonal steps (`#f4f1de` -> `#fbf9ee` / `#eae6cf`) and subtle 1px warm borders (`#e5e1cc` / `#d6d1b8`).
- Soft radial scrims (`from-surface/85 via-surface/55 to-transparent`) when placing dark text over hero photography.

## Shapes

- Crisp, restrained radii: `6px` for small badges/tags, `8px` (`--r`) for buttons and inputs, `14px` (`--r-lg`) for cards and modals, full pill (`9999px`) for brand icon frames and status dots.

## Components

- **Primary Action:** Solid `#306349` fill, `#f4f1de` text, `#3c7357` hover, soft green focus ring (`rgba(48, 99, 73, 0.22)`).
- **Brand Mark:** Circular or softly-rounded framed `icon.svg` imported from `@itineriaplan/brand`.
- **Studio Primitives:** Built with shadcn/ui (Radix + Tailwind v4) mapped to `@itineriaplan/brand` CSS variables (`packages/brand/tokens.css`) so light and dark themes stay automatic.

## Do's and Don'ts

- **Do** preserve `HeroCarousel.tsx`'s look and energy as the anchor for all landing sections.
- **Do** use warm cream/forest tonal contrast so Studio feels alive and clearly structured without neon clutter.
- **Do** import shared color/typography tokens and the UI brand mark from `@itineriaplan/brand`.
- **Don't** introduce cold gray/blue Tailwind defaults (`slate-*`, `gray-*`, `blue-*`) where warm brand neutrals belong.
- **Don't** share marketing components from `apps/landing` with `apps/studio` or vice versa.
- **Don't** leave legacy `apps/studio/inertia/css/app.css` rules fighting Tailwind v4 Preflight.
