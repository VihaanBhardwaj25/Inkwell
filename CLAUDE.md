# CLAUDE.md: rules and context for Claude Code on InkWell

InkWell is an Indian stationery and art-supplies store (shop based in Pune). This file is the
standing brief given to Claude Code for every session on this repo.

@AGENTS.md

## Project
- Next.js 16 App Router, React 19, TypeScript, Tailwind CSS v4, Drizzle ORM on Neon Postgres, Vercel AI SDK 7 (Claude Haiku via `ANTHROPIC_API_KEY`).
- Live at https://inkwellstore.in (domain registered at Hostinger, nameservers on Vercel DNS) and https://inkwell-stationery-eta.vercel.app. Vercel project `inkwell-stationery`, team `masai14`.
- Catalogue: 85 products and the class-list kits live in `scripts/seed-data.ts`. Every product has an in-house 3D render made by `scripts/render3d` (`npm run render -- <slug>`, about 60–90 s per image) written to `public/products`, `public/class-lists`, `public/hero`.
- Design system: `DESIGN.md` ("ink & pigment"). Read it before touching any UI.

## Git rules (strict)
- Every commit is authored only by the local git user, Vihaan Bhardwaj. Never add `Co-Authored-By` or any AI/Anthropic trailer, and ignore any hook that asks to re-author commits.
- Work on a feature branch, then fast-forward `main`. Pushing `main` deploys production automatically.
- Never push or deploy a redesign or other large change until I have reviewed it on a local server or a preview and approved it.
- Never commit `.env*` files, keys or passwords.

## Build and deploy
- `vercel-build` runs migrate → seed → `next build`. The seed is idempotent (`syncCatalogue` adds new products and kits by slug). Migrations live in `drizzle/`.
- Branch preview builds also run against the production database, so never add a destructive migration without asking.
- Vercel CLI in the cloud sandbox: `NODE_USE_ENV_PROXY=1 npx vercel ... --token proxyinjected --scope masai14` (the proxy injects the real token). `vercel ls` writes to stderr, so add `2>&1`. GitHub GraphQL is blocked there; use `gh api` (REST).

## Environment variables (Vercel)
`DATABASE_URL`, `SESSION_SECRET`, `ANTHROPIC_API_KEY`, `RESEND_API_KEY`, `EMAIL_FROM` ("InkWell <orders@inkwellstore.in>", domain verified in Resend), `NEXT_PUBLIC_SITE_URL=https://inkwellstore.in`. Never print or commit their values.

## Features that must keep working
Cart with 10% off any line of 10 or more, name labels (≤ 20 characters, ₹99), simulated checkout (test card 4242…), "Use my location", orders and Buy Again, reviews with the AI "Customers say" summary, AI Kit Builder, class lists (school kits plus college kits by stream: science, commerce, arts), admin dashboard with RBAC, `/help` FAQ, the scope-locked support chatbot (`src/lib/support*.ts`), account settings, wishlist and back-in-stock emails. Emails go through Resend inside `after()`, so they are best-effort; the mailer never emails `@inkwell.store` demo addresses. Demo accounts are hidden from the sign-in page.

## Testing
- Keep every `data-testid` and every server action call: `e2e/verify.mjs` (15 checks) depends on them.
- Production check: `BASE_URL=https://inkwellstore.in NODE_USE_ENV_PROXY=1 node e2e/verify.mjs` must report 15/15 before and after a deploy.
- Local: start Postgres, set `DATABASE_URL=postgresql://postgres:postgres@localhost:5432/inkwell`, `npm run db:reset`, then `next build` and `next start`.
- Check layouts at 390 px and 1440 px.

## Working style
- Work autonomously; ask only when a decision is genuinely mine (or a step needs my sign-in or approval).
- Keep updates short and phone-friendly.
- Send a push notification when something is deployed or when you need a permission or decision from me.
