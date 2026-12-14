# InkWell design system (v3): ink & pigment

Clean, premium and fluid: lots of white space, frosted glass for anything that floats, spring
motion. It must not read as a copy of any big-tech store. The identity comes from what InkWell
sells: royal-blue fountain-pen ink, and the pigments in a paint box. Colour is confident but
placed with intent: one bold moment (the hero's watercolour blooms), and quiet pigment tints
everywhere else.

## Never use
Handwriting fonts, ruled-paper backgrounds, highlighter swipes, washi tape or polaroids,
cream/linen backgrounds, emoji, cartoon borders, all-caps tracked labels, pure black
(`#000`) surfaces, Apple blue (`#0071e3`).

## Colour (defined in `src/app/globals.css`, usable as Tailwind colours)
| Token | Value | Use |
| --- | --- | --- |
| `accent` / `royal` | `#3a2fe6` | Royal ink. Primary buttons, links, focus, the logo drop |
| `night` | `#16144a` (`night-2` `#201d5e`) | Night ink. Dark sections, dark buttons, active pills |
| `saffron` | `#ffb81c` | Paper aisle, bulk savings band |
| `rose` | `#ee3f72` | Art aisle |
| `leaf` | `#0fa37a` | School aisle |
| `ink` / `ink-2` / `ink-3` | `#17163a` / `#5d5c78` / `#85849c` | Text: primary, secondary, meta |
| `tile` / `tile-2` | `#f4f4f9` / `#e8e7f1` | Neutral surfaces |
| `success` / `warning` / `danger` | `#0b8a5f` / `#b64400` / `#d70032` | Status |

Each pigment has a `-tint` (surface) and `-deep` (text on that tint, AA contrast), e.g.
`bg-rose-tint text-rose-deep`.

**Aisles own pigments:** writing = royal, paper = saffron, art = rose, school = leaf. Use
`pigmentClass(category)` from `src/lib/pigments.ts`. It sets `--pg`, `--pg-tint` and
`--pg-deep`, so a product image well is `bg-[var(--pg-tint)]` with that class. Product cards,
product pages and the home category tiles do this.

**Ink blooms:** the four `public/hero/bloom-*.webp` images (made by `scripts/blooms.mjs`) are
watercolour blooms with darker rims. Only the home hero uses them, `mix-blend-multiply`, and
only `transform` animates. Don't scatter them on other pages.

The **AI gradient** is built from the pigments (royal, violet, rose, saffron, leaf) and is only
for AI features: `.ai-ring`, `.ai-glow`, `.ai-text` (on light), `.ai-text-dark` (on night).

## Type
- **Headings: Familjen Grotesk** (`--font-display`; every `h1`–`h4` and `.t-hero`/`.t-display`/`.t-headline`/`.t-title`). A grotesk with ink traps, the notches cut where strokes meet so ink doesn't pool. That's why it's ours.
- **Body and UI: Inter** (`--font-sans`, optical sizing).

| Class | Size | Use |
| --- | --- | --- |
| `.t-hero` | clamp(48px, 8vw, 96px) / 1.03, 700, -0.035em | one per page max (home hero) |
| `.t-display` | clamp(40px, 5.5vw, 64px) / 1.05, 700, -0.036em | section headlines |
| `.t-headline` | clamp(30px, 3.6vw, 44px) / 1.1, 650, -0.028em | page titles |
| `.t-title` | clamp(22px, 2.2vw, 28px) / 1.2, 650, -0.02em | card titles, panel headings |
| `.t-lead` | clamp(19px, 1.6vw, 24px) / 1.4, 450, ink-2 | subheads under headlines |
| body | 17px / 1.47, -0.01em | default |
| `.t-small` | 14px / 1.43 | meta, captions |
| `.t-micro` | 12px / 1.33 | legal, badges |
Prices use `tabular-nums` (`data-tabular`). Sentence case everywhere.

## Interaction
Everything clickable shows the pointer (hand) cursor: set globally in `globals.css`, because
Tailwind v4 resets buttons to the arrow.

## Shape & depth
- Cards and tiles: `rounded-[28px]` (large), `rounded-[20px]` (medium), `rounded-[14px]` (small items). Inputs `rounded-[12px]`. Buttons are pills.
- Shadows are rare. Tiles sit flat on white. Floating layers (menus, popovers, sheets) use `shadow-float`.
- Hairlines are `border-hair` and only where they separate content.

## Components (in `src/components/`)
- `ui.tsx`: `Button` (variants `primary` royal-ink pill, `secondary` tile pill, `dark` night-ink pill, `ghost`, `link`), `Sheet` (frosted side drawer), `Modal` (frosted centred dialog), `QuantityStepper`, `Stars`, `StockBadge`, `Badge`.
- `motion.tsx`: `Reveal` (fade + 24px rise on scroll into view), `Stagger`/`StaggerItem`, `Parallax`, `CountUp`. Always `once: true`. Never animate more than needed.
- `product-card.tsx`: image on its aisle's pigment tint, name, price, rating, quick-add.
- `section.tsx`: `Container` (max-w 1240, px-5/6), `SectionHead` (headline + optional lead + right-aligned "link ›").
- `site-header.tsx`: 52px frosted global nav; `site-footer.tsx`: dense link footer.

## Motion
- Easing `--ease-out: cubic-bezier(0.22, 1, 0.36, 1)`; reveals 0.7–0.9s; hovers 0.25s.
- Springs for drawers and modals (`stiffness ~380, damping ~36`); layout animations for list changes.
- Product images: subtle `scale(1.04)` on card hover.
- Respect `prefers-reduced-motion`: everything still works, just no movement.

## Copy voice
Short and declarative: "Write beautifully.", "Everything for the new term.",
"Buy more. Save more." No exclamation marks, no emoji, no jokes.

## Non-negotiables for every page
- Keep **every `data-testid`** and every server action call exactly as they are. The E2E suite (`e2e/verify.mjs`) depends on them.
- Keep all functionality, routes and copy semantics (labels like "Add to cart", "Buy again", "Use my location", "Fill in the test card", "AI-generated from customer reviews").
- Mobile-first: check 390px and 1440px.
