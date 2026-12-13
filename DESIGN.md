# InkWell design system (v2): Apple × Meta retail

The site should feel like apple.com/store crossed with meta.com: calm, premium, engineered. Lots
of white space, big confident type, products on soft grey tiles, frosted glass for anything that
floats, fluid spring motion. Nothing playful or "school-themed" in the chrome. The products
supply the colour.

## Never use (v1 leftovers)
Serif or handwriting fonts (`font-display`, `--font-hand`, Young Serif, Kalam), ruled-paper
backgrounds, highlighter swipes, washi tape or polaroids, cream/linen backgrounds,
`paper-card`, `.ruled`, `.highlight`, `chip` pigment dots, emoji, drop-shadowed cartoon
borders, all-caps tracked labels.

## Tokens (defined in `src/app/globals.css`, usable as Tailwind colours)
| Token | Value | Use |
| --- | --- | --- |
| `bg-canvas` | `#ffffff` | page background |
| `bg-tile` | `#f5f5f7` | product image tiles, section bands, inputs at rest |
| `bg-tile-2` | `#e8e8ed` | pressed/hover tile, dividers on tiles |
| `text-ink` | `#1d1d1f` | primary text |
| `text-ink-2` | `#6e6e73` | secondary text |
| `text-ink-3` | `#86868b` | tertiary/meta text |
| `border-hair` | `rgb(0 0 0 / 0.08)` | hairlines |
| `bg-accent` / `text-accent` | `#0071e3` | primary actions, links (`text-link` `#0066cc` for inline links) |
| `text-success` | `#1d8a4e` | savings, in stock |
| `text-warning` | `#b64400` | low stock, "New" |
| `text-danger` | `#d70015` | errors, out of stock |
| `bg-night` | `#000000` / `bg-night-2` `#161617` | dark showcase sections |

The **AI gradient** (Apple-Intelligence style) is only for AI features: `.ai-ring`
(animated gradient border), `.ai-text` (gradient text), `.ai-glow` (soft blurred halo).

## Type: Inter (variable, optical sizing) everywhere
| Class | Size | Use |
| --- | --- | --- |
| `.t-hero` | clamp(48px, 8vw, 96px) / 1.03, 700, -0.04em | one per page max (home hero) |
| `.t-display` | clamp(40px, 5.5vw, 64px) / 1.05, 700, -0.035em | section headlines |
| `.t-headline` | clamp(30px, 3.6vw, 44px) / 1.1, 650, -0.028em | page titles |
| `.t-title` | clamp(22px, 2.2vw, 28px) / 1.2, 650, -0.02em | card titles, panel headings |
| `.t-lead` | clamp(19px, 1.6vw, 24px) / 1.4, 450, -0.012em, ink-2 | subheads under headlines |
| body | 17px / 1.47, -0.01em | default |
| `.t-small` | 14px / 1.43 | meta, captions |
| `.t-micro` | 12px / 1.33 | legal, badges |
Prices use `tabular-nums` (`data-tabular`). Sentence case everywhere.

## Shape & depth
- Cards and tiles: `rounded-[28px]` (large), `rounded-[20px]` (medium), `rounded-[14px]` (small items). Inputs `rounded-[12px]`. Buttons are pills.
- Shadows are rare. Tiles sit flat on white. Floating layers (menus, popovers, sheets) use `shadow-float`.
- Hairlines are `border-hair` and only where they separate content.

## Components (in `src/components/`)
- `ui.tsx`: `Button` (variants `primary` blue pill, `secondary` grey pill, `dark` black pill, `ghost`, `link`), `Sheet` (frosted side drawer), `Modal` (frosted centred dialog), `QuantityStepper`, `Stars`, `StockBadge`, `Badge`.
- `motion.tsx`: `Reveal` (fade + 24px rise on scroll into view), `Stagger`/`StaggerItem`, `Parallax`, `CountUp`. Always `once: true`. Never animate more than needed.
- `product-card.tsx`: tile image on `bg-tile`, name, price, rating, quick-add.
- `section.tsx`: `Container` (max-w 1240, px-5/6), `SectionHead` (headline + optional lead + right-aligned "link ›").
- `site-header.tsx`: 52px frosted global nav; `site-footer.tsx`: Apple-style dense footer.

## Motion
- Easing `--ease-out: cubic-bezier(0.22, 1, 0.36, 1)`; reveals 0.7–0.9s; hovers 0.25s.
- Springs for drawers and modals (`stiffness ~380, damping ~36`); layout animations for list changes.
- Product images: subtle `scale(1.04)` on card hover.
- Respect `prefers-reduced-motion`: everything still works, just no movement.

## Copy voice
Short, declarative, Apple-like: "Write beautifully.", "Everything for the new term.",
"Buy more. Save more." No exclamation marks, no emoji, no jokes.

## Non-negotiables for every page
- Keep **every `data-testid`** and every server action call exactly as they are. The E2E suite (`e2e/verify.mjs`) depends on them.
- Keep all functionality, routes and copy semantics (labels like "Add to cart", "Buy again", "Use my location", "Fill in the test card", "AI-generated from customer reviews").
- Mobile-first: check 390px and 1440px.
