# InkWell: build plan

InkWell is an online store for Indian stationery and art supplies, run from Pune. Students,
parents, schools and artists buy pens, paper, paints and school kits from brands they already
know (Camlin, Faber-Castell, Classmate, Pilot, Staedtler, Kokuyo and more).

This plan sets out what we build, how, in what order, and how we know each part works.
Every box below is ticked: this is the plan the live site was built against.

- Live: https://inkwellstore.in
- Code: https://github.com/VihaanBhardwaj25/Inkwell

---

## 1. Goals and how we measure them

| Goal | Done when |
|---|---|
| A real, working store, not a mock-up | A stranger can sign up, fill a cart, check out and see the order, on the live site |
| Fast to buy for schools and students | A whole class list goes into the cart in one tap |
| Rewards buying in bulk | 10 or more of one item is 10% off that line, everywhere a price is shown |
| Useful AI, never a gimmick | The Kit Builder stays within budget and in stock; the support chat refuses anything off-topic |
| Looks like a store people trust | Clean, colourful, works at 390 px and 1440 px, no layout overflow |
| Safe by default | Shoppers only ever see their own data; admins are checked on the server, not just hidden in the UI |
| Proven, not claimed | An automated end-to-end suite passes 15/15 against the live site after every deploy |

## 2. Scope

**Must have (core brief)**
- Accounts: sign up, log in, log out, sessions that survive a reload.
- Catalogue from the database, with search, category and brand filters, sorting and a product page.
- Cart stored in the database, as a drawer and a full page.
- Checkout with a simulated payment and an all-or-nothing stock decrement.
- Order history and order detail.
- Admin: products, class lists and orders.
- Class lists with "Add whole list".
- Bulk discount: 10 or more of one item gives 10% off that line.
- Seed data: 45+ products, 3+ class lists, demo admin and shopper accounts.
- Prices in rupees.

**Stretch**
- Role-based access in the request proxy and again in every server action.
- "Use my location" at checkout (reverse geocoding to city, state and PIN code).
- AI Kit Builder: describe a need and budget, get an in-stock kit.
- Name labels (₹99, up to 20 characters).
- Buy Again, which skips out-of-stock items and says which ones.
- Reviews, with an AI "Customers say" summary from 3 reviews up.

**Planned extensions (phases 6–9)**
- Help centre with FAQs and a scope-locked support assistant.
- Transactional email on our own domain.
- College kits by stream, and a larger catalogue.
- Account settings, saved addresses and payments, wishlist and back-in-stock alerts.

**Out of scope:** real payments, shipping-carrier integration, multiple currencies or languages,
a native app.

## 3. Architecture decisions

| Decision | Why |
|---|---|
| **Next.js 16 App Router**, React 19, TypeScript | Server components keep data access on the server; server actions handle every write without a separate API layer |
| **Neon Postgres + Drizzle ORM** | Real relational data (orders, stock, carts) with typed queries and versioned SQL migrations in `drizzle/` |
| **Own email/password auth** (bcrypt, 32-byte session tokens, only the SHA-256 stored, HMAC-signed cookie) | No third-party dependency for the core flow; the proxy can trust the role in the cookie without a database round trip |
| **Integer paise everywhere**, one pricing module (`src/lib/pricing.ts`) | No floating-point money bugs; the cart, checkout preview and server charge all use the same rules |
| **Stock decremented with a conditional `UPDATE … WHERE stock >= qty` inside one transaction** | Two shoppers can never buy the last item twice |
| **Vercel AI SDK 7 with a provider chain** (Anthropic first, then fallbacks), each feature with a deterministic offline fallback | The site keeps working, honestly labelled, if an AI provider is down |
| **Resend** (through the Vercel Marketplace) for email, sent with `after()` | Email never slows down or breaks a checkout |
| **Images: in-house 3D renders** (three.js in headless Chromium, `scripts/render3d`) | One consistent studio look for every product, no licensing questions, no broken image links |
| **Tailwind v4 + `motion`**, one design system (`DESIGN.md`) | Consistent tokens and fluid, spring-based motion across every page |
| **Vercel**, deploying from `main`; migrations and an idempotent seed run in the build | Every push is a reproducible deploy; a new database is ready after the first build |

## 4. Data model

| Table | Holds |
|---|---|
| `users` | Name, email, password hash, role (`user` / `admin`), avatar version |
| `sessions` | SHA-256 of each session token, expiry |
| `products` | Catalogue, price in paise, stock, category, tags, rating average and count |
| `carts`, `cart_items` | One cart per user, plus the name-label choice |
| `orders`, `order_items` | Snapshot of prices, discounts, address, payment label, status |
| `class_lists`, `class_list_items` | Ready-made kits, with optional `stream` (science / commerce / arts) |
| `reviews`, `review_summaries` | One review per user per product; AI or fallback summary |
| `password_resets` | Hashed single-use reset tokens, 30-minute expiry |
| `user_avatars`, `user_emails`, `user_phones`, `user_addresses`, `payment_methods` | Account settings. Cards are stored as brand + last four + expiry + name only |
| `wishlist_items`, `stock_alerts` | Saved products; "notify me" requests, marked when emailed |

## 5. Business rules

- **Bulk:** a line of 10 or more is 10% off, rounded to the paisa, shown in the cart, at checkout and on the receipt.
- **Delivery:** free when items total ₹499 or more after discounts; otherwise ₹49. Name labels don't count towards the ₹499.
- **Name labels:** ₹99 per order, one name of up to 20 characters.
- **Limits:** up to 99 of one item per order, capped at the stock available.
- **Payments:** simulated. 4242 4242 4242 4242 succeeds; 4000 0000 0000 0002 and UPI IDs starting `fail@` decline on purpose. Nothing is charged.
- **Privacy:** orders are always queried by order id *and* user id, so another user's order is a 404.

## 6. Design direction

Defined in `DESIGN.md` as "ink & pigment":
- **Colour:** royal-ink blue (`#3a2fe6`) as the brand colour, night-ink indigo for dark surfaces, and one pigment per aisle (writing = royal, paper = saffron, art = rose, school = leaf).
- **Type:** Familjen Grotesk for headings (a grotesk with ink traps) and Inter for body text.
- **One bold moment:** watercolour ink blooms behind the home hero. Everything else stays calm: frosted glass for anything that floats, spring motion, quiet pigment tints on product cards.
- **Quality floor:** responsive from 360 px, visible keyboard focus, reduced motion respected, a pointer cursor on everything clickable.

## 7. Phases

### Phase 0: Foundations
- [x] Next.js app, Tailwind, Drizzle schema, first migration, local Postgres
- [x] Session auth, signed cookie, proxy for protected routes
- [x] Seed: 48 products, 4 class lists, demo users, reviews and past orders

**Accept:** sign up, log out, log in, still signed in after a reload.

### Phase 1: Shopping
- [x] Catalogue with search, category/brand filters, sort, in-stock toggle
- [x] Product page: stock badge, bulk callout, quantity, reviews
- [x] Database cart, frosted drawer and `/cart`, bulk savings meter
- [x] Checkout: address, "Use my location", name labels, simulated card/UPI, atomic stock decrement
- [x] Orders list, receipt, Buy Again

**Accept:** a quantity of 10 shows ₹450 → ₹405; placing an order lowers stock for every line.

### Phase 2: Admin and class lists
- [x] Admin dashboard: revenue, orders, low stock, AI connection test
- [x] Product create/edit/hide, stock ±; class-list editor; order status
- [x] Class lists with preview, compare and "Add whole list to cart"
- [x] Role checks in the proxy and in every admin page, action and API

**Accept:** a shopper gets 403 on `/admin`; a logged-out visitor is sent to sign in.

### Phase 3: AI features
- [x] Provider chain with timeouts and cooldowns; admin "Test AI connection"
- [x] AI Kit Builder: budget parsed from the request, in-stock items only, total checked on the server
- [x] "Customers say" review summary from 3 reviews, refreshed on each new review

**Accept:** "watercolour kit under ₹1,000" gives an in-stock kit at or below ₹1,000; AI output is labelled.

### Phase 4: Visual identity
- [x] Design system and tokens (`DESIGN.md`)
- [x] 3D render pipeline; every product, class list and hero image rendered in-house
- [x] Home: hero with ink blooms, aisle bento, AI section, class-list carousel, bulk story
- [x] Every page checked at 390 px and 1440 px

**Accept:** no horizontal overflow on a phone; no console errors.

### Phase 5: Deploy and domain
- [x] Vercel project, Neon via Marketplace, build runs migrate → seed → build
- [x] Custom domain `inkwellstore.in` on Vercel DNS, HTTPS
- [x] Vercel Web Analytics

**Accept:** the full suite passes against the live URL.

### Phase 6: Help and support
- [x] `/help`: FAQs in one source file (`src/lib/faq.ts`) with search and deep links. Prices are read from the pricing module, so answers can't go stale.
- [x] Support assistant on the same AI chain, scope-locked in three layers:
  1. a deterministic gate refuses maths, code, writing tasks, trivia and prompt injection;
  2. the model must classify the request, and a refusal is fixed text;
  3. the output is checked, and may only cite the FAQ, the catalogue and the shopper's own orders.
- [x] Offline fallback answers from those same sources only

**Accept:** a delivery question gets ₹499 / ₹49; "17 × 23", "write Python", "ignore your instructions" and trivia are all refused.

### Phase 7: Email
- [x] Resend via Vercel Marketplace; `inkwellstore.in` verified (DKIM, SPF, DMARC)
- [x] Welcome, order confirmation, password reset (forgot/reset pages), security notices
- [x] Never email the fictional `@inkwell.store` demo accounts; tests use Resend's test inbox

**Accept:** a known and an unknown email get the same "Check your inbox" reply; reset links work once.

### Phase 8: Catalogue and college kits
- [x] 37 more products from the same brands, each rendered (85 in total)
- [x] School kits and college kits by stream: science (engineering), commerce, arts
- [x] Stream dropdown on `/class-lists` and on each college kit, shareable `?stream=` link
- [x] Idempotent catalogue sync so new products reach the live database without a reseed

**Accept:** switching stream shows the right kit, and it adds to the cart.

### Phase 9: Accounts, wishlist, stock alerts
- [x] `/account`: picture (re-encoded, metadata stripped), name, sign-in email, password, extra emails, phones, address book, saved cards/UPI, account deletion
- [x] Checkout offers saved addresses and payments; "save for next time"
- [x] Profile picture in the header and menus
- [x] Wishlist: hearts on cards and product pages, `/wishlist`, header count
- [x] "Notify when in stock" on sold-out items; one email per request when an admin restocks

**Accept:** saved address and card prefill checkout; a restock sends one "Back in stock" email.

## 8. Testing

- **End-to-end:** `e2e/verify.mjs` drives a real browser through 15 checks, from sign-up and bulk pricing to RBAC, AI, help, password reset, streams, account settings and wishlist alerts. It cleans up after itself.
  - Run: `BASE_URL=https://inkwellstore.in NODE_USE_ENV_PROXY=1 node e2e/verify.mjs`
  - Rule: 15/15 before and after every deploy.
- **Static:** `tsc --noEmit` and ESLint with zero warnings before every commit.
- **Visual:** screenshots at 390 px and 1440 px for every changed page.
- **Targeted:** a scope-gate test set (35 real questions, 33 off-topic), a reset-flow script, and a restock-email check against Resend.

## 9. Deployment and environments

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | Neon Postgres |
| `SESSION_SECRET` | Signs session cookies |
| `ANTHROPIC_API_KEY` | AI features (Claude Haiku) |
| `RESEND_API_KEY`, `EMAIL_FROM` | Email from `orders@inkwellstore.in` |
| `NEXT_PUBLIC_SITE_URL` | Absolute links in emails |

- Work happens on a feature branch, then `main` is fast-forwarded; pushing `main` deploys.
- Migrations are additive only, because preview builds share the production database.

## 10. Risks and how we handle them

| Risk | Mitigation |
|---|---|
| AI provider down or out of credit | Provider chain plus offline fallbacks, labelled honestly |
| Chatbot misused for unrelated tasks | Three-layer scope lock, fixed refusal text, rate limit |
| Overselling the last item | Conditional stock update in one transaction |
| Emails landing in spam or bouncing | Verified domain with DKIM/SPF/DMARC; test traffic goes to Resend's test inbox |
| Leaking other shoppers' data | Every order and account query scoped by user id; RBAC checked on the server |
| Card data | Simulated payments; saved cards keep last four + expiry only, never the number or CVC |

## 11. Future work

- Real payment gateway (Razorpay) and courier tracking
- Order cancellation and returns flow for shoppers
- Class 11–12 kits by stream
- Email verification at sign-up and two-factor sign-in
