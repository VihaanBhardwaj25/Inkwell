# InkWell — Stationery & Art Supplies

A production-grade e-commerce store for students, schools and artists: a database-backed
catalogue of 85 stationery and art products, ready-made class lists, a persistent cart with
automatic bulk pricing, a simulated checkout, order history with Buy Again, an RBAC-guarded
admin dashboard, and two AI features — the **AI Kit Builder** and **“Customers say” review
summaries**.

**Live:** https://inkwellstore.in (also https://inkwell-stationery-eta.vercel.app). Public, no passcode.

**Database:** Neon Postgres (serverless), accessed through Drizzle ORM.

**Repo extras:** [`PLAN.md`](PLAN.md) (the build plan), [`CLAUDE.md`](CLAUDE.md) (the rules given to Claude Code), [`DESIGN.md`](DESIGN.md) (design system), [`logs/`](logs/) (exported Claude Code sessions, redacted).

| Demo account | Email | Password | What to try |
| --- | --- | --- | --- |
| Admin | `admin@inkwell.store` | `Admin@1234` | `/admin`: add/edit products, class lists, order status |
| Shopper | `shopper@inkwell.store` | `Shopper@1234` | 2 past orders (Buy Again skips the out-of-stock Tombow pens), reviews |
| Second shopper | `student@inkwell.store` | `Student@1234` | Order-privacy checks (can't open the shopper's orders) |

These accounts aren't shown on the sign-in page; type the email and password to use them.

## Stack

- **Next.js 16 (App Router, TypeScript, Tailwind CSS v4)**: server components for pages, server actions for every mutation, `proxy.ts` as the first auth gate.
- **Neon Postgres + Drizzle ORM** (`pg` driver with Fluid Compute pool handling). Schema in `src/db/schema.ts`, SQL migrations in `drizzle/`.
- **Auth**: email/password with bcrypt hashes, 32-byte random session tokens (only their SHA-256 is stored), HTTP-only `SameSite=Lax` cookies signed with HMAC so the proxy can trust the role without a DB round-trip.
- **AI**: Vercel AI SDK 7 structured output (`generateText` + `Output.object` + Zod) with a provider chain (`src/lib/ai.ts`).
- **Design**: an "ink & pigment" system. Royal-ink blue is the brand colour, each aisle owns a pigment (saffron, rose, leaf), headings are set in Familjen Grotesk (a grotesk with ink traps), and watercolour ink blooms open the home page. It keeps frosted-glass nav, sheets and drawers and spring animations from `motion`. Every page is responsive down to 360 px phones. See `DESIGN.md`.
- **Imagery**: every product, class-list and hero image is an in-house 3D studio render (three.js models lit and rendered headlessly by `scripts/render3d/`), served as transparent WebP from `/public`, so there are no broken or third-party image links.

## Feature map

| Requirement | Where |
| --- | --- |
| Sign up / log in / persistent sessions | `src/app/actions/auth.ts`, `src/lib/auth.ts`, `src/lib/session-token.ts` |
| DB catalogue, live search, category/brand facets, sort | `src/lib/queries.ts`, `src/app/shop`, `src/components/shop-controls.tsx` |
| Product page: stock badge, bulk callout, qty, reviews | `src/app/products/[slug]` |
| Persistent DB cart, frosted drawer + `/cart` | `src/app/actions/cart.ts`, `src/components/cart-drawer.tsx` |
| Checkout, simulated payment, atomic stock decrement | `src/app/actions/orders.ts` (conditional `UPDATE … WHERE stock >= qty` inside one transaction) |
| Orders + receipts | `src/app/orders` |
| Admin: products, class lists, all orders + status | `src/app/admin`, `src/app/actions/admin.ts` |
| Class lists + “Add whole list” | `src/app/class-lists`, `addClassListToCart` |
| Bulk discount (10+ ⇒ 10% off the line) | `src/lib/pricing.ts`, the single source of truth for client previews and server charging |
| RBAC | `src/proxy.ts` (optimistic, signed cookie) + `requireAdmin`/`assertAdmin` in every admin page, action and API; orders are queried with `WHERE id = ? AND user_id = ?`, so another user's order is a 404 |
| Help centre (51 FAQs, search, deep links like `/help#delivery-cost`) | `src/lib/faq.ts` (single source, numbers pulled from `pricing.ts`), `src/app/help`, `src/components/help-center.tsx` |
| Support assistant (scope-limited) | `src/lib/support.ts`, `src/lib/support-scope.ts`, `src/components/support-chat.tsx`. Uses the Kit Builder's provider chain. Scope is enforced three ways: a deterministic gate refuses maths, code, writing tasks, general knowledge and prompt injection before any model call; the model must return `inScope` and a false verdict returns a fixed refusal; answers are checked for code and may only cite the FAQ, the live catalogue and the shopper's own orders. Offline it answers by retrieval from those same sources. |
| Use my location | `src/components/checkout-form.tsx` + `src/app/api/geo/reverse` (Nominatim, BigDataCloud fallback) |
| AI Kit Builder | `src/lib/kit-builder.ts`: live in-stock inventory under budget → LLM picks + reasons → server re-validates IDs, stock and budget |
| Name labels (+₹99, ≤ 20 chars, live preview) | `src/components/name-label.tsx`, persisted on the cart and the order |
| Buy Again with skipped-item report | `buyAgain` in `src/app/actions/cart.ts`, notice in the cart drawer |
| Reviews + “Customers say” | `src/lib/review-summary.ts`: regenerated on every review once a product has 3+ |
| Bonus: budget & bulk-savings meter | cart drawer (`SavingsMeter`, per-line “add N more to unlock 10% off”) |
| Bonus: class list preview drawer + side-by-side comparison | `src/components/class-list-browser.tsx` |

## What I added beyond the minimum

- **Custom domain:** inkwellstore.in, bought at Hostinger and pointed at Vercel DNS.
- **College kits by stream:** science, commerce and arts kits next to the school class lists, switched with a Stream control; admins set each kit's stream.
- **Scope-locked support chatbot** that answers store questions from the FAQ, the live catalogue and the shopper's own orders, and refuses everything else (maths, code, trivia, prompt injection).
- **Help centre** with 51 searchable FAQs and deep links.
- **Account centre** (`/account`): profile picture, name, sign-in email and password changes, extra emails, phone numbers, an address book, saved cards and UPI IDs, and account deletion. Checkout pre-fills from saved details.
- **Wishlist** with header count, and **"Notify when in stock"** for sold-out items.
- **Real emails through Resend** from a verified domain: welcome, order confirmation (copied to extra emails), password reset, security notices and back-in-stock alerts.
- **In-house 3D product photography:** every product, kit and hero image is a three.js render made by `scripts/render3d`.
- **Budget and bulk-savings meter** in the cart, and a 15-check browser test suite (`e2e/verify.mjs`) run against production.

## AI provider chain

`src/lib/ai.ts` uses the first provider that responds:

1. `ANTHROPIC_API_KEY` (Claude Haiku)
2. `GOOGLE_GENERATIVE_AI_API_KEY` (Gemini Flash)
3. `OPENAI_API_KEY`
4. **Vercel AI Gateway** via the deployment's OIDC token. No key is needed, but the Vercel team must have a card on file to unlock the free monthly AI Gateway credit.
5. Neon AI Gateway (`NEON_AI_GATEWAY_*`, injected by the Neon integration)

If none respond, both features fall back to deterministic local logic and say so in the UI
(“Matched by keywords (AI offline)”, “Summarised automatically…”). The fallback is never
presented as AI. When a provider later becomes available, summaries upgrade themselves on the
next product view, or immediately via **Admin → Regenerate review summaries**.

## Environment variables

| Name | Required | Notes |
| --- | --- | --- |
| `DATABASE_URL`, `DATABASE_URL_UNPOOLED` | yes | Set automatically by the Vercel ↔ Neon integration |
| `SESSION_SECRET` | yes (prod) | 32+ random characters; signs session cookies |
| `NEXT_PUBLIC_SITE_URL` | no | Canonical URL for metadata |
| `ANTHROPIC_API_KEY` / `GOOGLE_GENERATIVE_AI_API_KEY` / `OPENAI_API_KEY` | no | Any one enables real AI; otherwise AI Gateway via OIDC is tried |

## Run locally

```bash
npm install
cp .env.example .env.local   # point DATABASE_URL at any Postgres
npm run db:migrate && npm run db:seed
npm run dev
```

`npm run db:reset` wipes and reseeds a non-production database. `npm run render` re-renders the
3D product, class-list and hero images (it needs Chromium with WebGL).

## Deployment

`vercel.json` runs `npm run vercel-build` = migrate → seed (idempotent: skipped when the
catalogue exists) → `next build`, so a fresh Neon database is ready after the first deploy.

## Test list

Checked against the live site (https://inkwellstore.in) on 18 Dec 2026 in a real browser,
including wrong use.

| # | What I checked | Result |
| --- | --- | --- |
| 1 | Sign up, log out, log back in; the session survives a page reload | Pass |
| 2 | "Add whole list" puts a full class list in the cart in one click (Class 5 Kit: 9 products, 14 pieces) | Pass |
| 3 | Setting a line to 10 applies 10% off that line (₹450 → ₹405) in the cart and at checkout | Pass |
| 4 | Typing a 26-character name label keeps only 20 characters and adds ₹99; placing the order decrements stock for every line and empties the cart | Pass |
| 5 | AI Kit Builder: "under ₹1,000" returns only in-stock items totalling ₹1,000 or less, and adds them all in one click | Pass |
| 6 | Wrong use: checkout with an empty cart is blocked (no Place order button, "Your cart is empty.") | Pass |
| 7 | Wrong use: logging in with the wrong password is refused ("That email and password don't match.") | Pass |
| 8 | Wrong use: signing up with an email that already has an account is refused | Pass |
| 9 | Wrong use: a shopper opening `/admin` gets 403, a logged-out visitor is sent to log in for `/cart`, `/checkout` and `/orders`, and another user's order returns 404 | Pass |
| 10 | Wrong use: the support chatbot refuses off-topic requests (maths, code, trivia, prompt injection) while answering store questions | Pass |

Also checked: a fake password-reset link is refused and "Forgot password" gives the same answer
for unknown emails (Pass); a search with no matches shows an empty state (Pass); an unknown
product URL shows the store's "We can't find that page." screen (Pass), though the HTTP status is
200 rather than 404 because the page is streamed.

## Verification

`e2e/verify.mjs` drives a real browser through 15 checks (signup and session, class list, bulk
discount, labels + geolocation + order + stock decrement, admin product, RBAC, kit builder, Buy
Again, 3rd/4th review summary, help centre, support chatbot, password reset, college kits,
account settings, wishlist). Latest run: **15/15 passed against https://inkwellstore.in on
18 Dec 2026.**

```bash
BASE_URL=https://inkwellstore.in node e2e/verify.mjs
```
