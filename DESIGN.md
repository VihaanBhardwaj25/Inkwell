# InkWell design system (v4): ink studio

Bold, high-contrast, tactile and kinetic. Warm archival paper for browsing, deep fountain-pen ink
bands for the moments that matter (home hero, AI Kit Builder, class-list header, auth showcase,
footer), so the page has a light/dark rhythm as you scroll. Editorial serif headlines, a clean
sans for UI, mono for every number. It must not read as an Apple clone: no stark white pages,
no centred white hero, no mega-menu, no flat pastel boxes.

## Never use
Pure white (`#fff`) page or card surfaces, pure black (`#000`), Apple blue (`#0071e3`), cobalt
outside AI features, white text on vermilion (fails contrast: use `text-accent-ink`), handwriting
fonts, emoji, all-caps tracked labels.

## Colour: 60 / 30 / 10 (tokens in `src/app/globals.css`, usable as Tailwind colours)
| Share | Token | Value | Use |
| --- | --- | --- | --- |
| 60 | `canvas` | `#f4efe6` | Alabaster paper: every browsing surface |
| 60 | `night` / `night-2` / `night-3` | `#11131a` / `#161925` / `#232838` | Ink bands, dark buttons, cart pill, toasts |
| 30 | `tile` (kraft) / `tile-2` | `#e8dfd1` / `#ddd2c0` | Section bands, wells, secondary buttons |
| 30 | `paper` | `#faf6ef` | Raised cards on the canvas (warm, never white) |
| 30 | `.glass` / `.glass-strong` / `.glass-dark` | frosted alabaster / ink | Nav pill, filter dock, menus, drawers |
| 10 | `accent` | `#e84a27` vermilion | Primary buttons, active states, bulk badges |
| 10 | `accent-deep` / `link` | `#b8350f` | Vermilion as text on paper (5.1:1) |
| 10 | `cobalt` / `cobalt-soft` / `cobalt-tint` | `#2b59ff` / `#9db3ff` / `#e3e9ff` | **AI only**: Kit Builder, "Customers say" |
| | `ink` / `ink-2` / `ink-3` | `#161925` / `#4a4740` / `#6a655c` | Text: primary, secondary, meta |

Text on vermilion is `accent-ink` (`#11131a`, 4.8:1). White on cobalt is 5.3:1.

**Aisle pigments (muted, as badges, glows and tinted wells, not loud boxes).** Token names are kept
from v3 so every page follows: `royal` = writing slate-teal `#2f5d62`, `saffron` = paper ochre
`#b9862a`, `rose` = art terracotta `#b4553d`, `leaf` = school forest-sage `#4e6b4b`. Each has `-tint`
and `-deep`. Use `pigmentClass(category)` from `src/lib/pigments.ts` (sets `--pg`, `--pg-tint`,
`--pg-deep`).

`.grain` adds a subtle paper-grain overlay to ink bands and image wells.

## Type
- **Display: Fraunces** (`--font-display`, every `h1`–`h4` and `.t-hero`/`.t-display`/`.t-headline`/`.t-title`), a variable editorial serif. Headlines use high optical size and the soft axis; the hero's rotating word is italic.
- **UI and body: Plus Jakarta Sans** (`--font-sans`).
- **Numbers: JetBrains Mono** (`--font-mono`). Anything with `data-tabular` (prices, counts, discount maths) is mono; order IDs use `font-mono`.

| Class | Size | Use |
| --- | --- | --- |
| `.t-hero` | clamp(52px, 8.4vw, 124px) / 0.94 | one per page max |
| `.t-display` | clamp(40px, 5.6vw, 76px) / 1 | section and page headlines |
| `.t-headline` | clamp(32px, 3.8vw, 50px) / 1.05 | smaller page titles |
| `.t-title` | clamp(22px, 2.2vw, 28px) | card and panel headings |
| `.t-lead` | clamp(18px, 1.5vw, 21px) / 1.5, ink-2 | subheads |
| `.t-kicker` | 12.5px mono, ink-3 | small factual labels (counts) |

Sentence case everywhere.

## Shape & depth
- Ink bands and big tiles `rounded-[30px]`–`[44px]`; cards `rounded-[26px]`; inputs `rounded-[14px]`; buttons are pills.
- Cards sit on the canvas as `bg-paper` with a hairline (`shadow-[inset_0_0_0_1px_var(--color-hair)]`) and lift to `shadow-[var(--shadow-lift)]` on hover.
- Floating layers use `.glass*` + `shadow-[var(--shadow-float)]`.

## Components (in `src/components/`)
- `site-header.tsx`: floating glass pill that compacts on scroll and writes `--hdr` (sticky bars use `top-[var(--hdr,72px)]`); a sliding ink pill marks the hovered/active link; Shop opens a compact glass panel; the mobile menu is a full-height ink sheet.
- `experience.tsx`: Lenis smooth scroll (fine pointers only) and magnetic pull on buttons; the system cursor is untouched. Add `data-magnetic` to pull an element toward the pointer, `data-lenis-prevent` on scrollable panels.
- `product-card.tsx`: 3D tilt on hover, quick-add that becomes a `− n +` stepper, and a 10-segment bulk meter once the item is in the cart.
- `motion.tsx`: `Reveal`, `Stagger`/`StaggerItem`, `Parallax`, `CountUp`, `MaskReveal` (masked line reveal for headlines; `SectionHead` uses it).
- `section.tsx`: `Container`, `SectionHead` (display headline, lead, pill link with a vermilion arrow).
- `ui.tsx`: `Button`, `Sheet`, `Modal`, `QuantityStepper`, `Stars`, `StockBadge`, `Badge`.

## Motion
- Easing `--ease-out: cubic-bezier(0.22, 1, 0.36, 1)`; springs for drawers, steppers and the nav pill.
- One orchestrated moment per page (hero line reveal); ambient motion is limited to slow pigment glows and the brand marquee.
- Respect `prefers-reduced-motion`: Lenis and the magnetic pull turn off, reveals render in place.

## Copy voice
Short and declarative: "Every great idea starts in ink.", "Four aisles. One desk.", "Buy more. Save more." No exclamation marks, no emoji.

## Non-negotiables for every page
- Keep **every `data-testid`** and every server action call exactly as they are. The E2E suite (`e2e/verify.mjs`) depends on them.
- Keep all functionality, routes and copy semantics (labels like "Add to cart", "Buy again", "Use my location", "Fill in the test card", "AI-generated from customer reviews").
- Mobile-first: check 390px and 1440px, no horizontal scroll.
