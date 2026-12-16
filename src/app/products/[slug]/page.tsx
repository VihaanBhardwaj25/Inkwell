import { and, desc, eq, inArray, ne } from "drizzle-orm";
import { BadgeCheck, Check, ChevronRight, MessageSquareText, ShieldCheck, Sparkles, Tag, Truck } from "lucide-react";
import type { Metadata } from "next";
import { after } from "next/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { BuyBox } from "@/components/buy-box";
import { Reveal } from "@/components/motion";
import { PdpRatingBars } from "@/components/pdp-rating-bars";
import { ProductCard } from "@/components/product-card";
import { ProductImage } from "@/components/product-image";
import { ReviewForm } from "@/components/review-form";
import { Stars, StockBadge } from "@/components/ui";
import { db } from "@/db";
import { orderItems, orders, products, reviews, reviewSummaries, users } from "@/db/schema";
import { aiProvidersConfigured } from "@/lib/ai";
import { getCurrentUser } from "@/lib/auth";
import { categoryLabel } from "@/lib/catalog";
import { formatINR } from "@/lib/money";
import { FREE_SHIPPING_MIN, LABEL_FEE, SHIPPING_FEE } from "@/lib/pricing";
import { pigmentClass } from "@/lib/pigments";
import { cardColumns } from "@/lib/queries";
import { refreshProductReviews, SUMMARY_MIN_REVIEWS } from "@/lib/review-summary";

type Params = Promise<{ slug: string }>;

async function getProduct(slug: string) {
  const [p] = await db.select().from(products).where(eq(products.slug, slug)).limit(1);
  return p ?? null;
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const p = await getProduct((await params).slug);
  if (!p) return { title: "Product not found" };
  return { title: `${p.brand} ${p.name}`, description: p.description.slice(0, 160), openGraph: { images: [p.imageUrl] } };
}

export default async function ProductPage({ params }: { params: Params }) {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product || (!product.isActive && (await getCurrentUser())?.role !== "admin")) notFound();
  const user = await getCurrentUser();

  const [reviewRows, [summary], related] = await Promise.all([
    db
      .select({ id: reviews.id, rating: reviews.rating, title: reviews.title, body: reviews.body, createdAt: reviews.createdAt, userId: reviews.userId, author: users.name })
      .from(reviews)
      .innerJoin(users, eq(users.id, reviews.userId))
      .where(eq(reviews.productId, product.id))
      .orderBy(desc(reviews.createdAt)),
    db.select().from(reviewSummaries).where(eq(reviewSummaries.productId, product.id)),
    db
      .select(cardColumns)
      .from(products)
      .where(and(eq(products.category, product.category), ne(products.id, product.id), eq(products.isActive, true)))
      .orderBy(desc(products.reviewCount))
      .limit(4),
  ]);

  // Which reviewers actually bought it (for the "Verified purchase" badge)
  const buyerIds = reviewRows.length
    ? new Set(
        (
          await db
            .selectDistinct({ userId: orders.userId })
            .from(orderItems)
            .innerJoin(orders, eq(orders.id, orderItems.orderId))
            .where(and(eq(orderItems.productId, product.id), inArray(orders.userId, reviewRows.map((r) => r.userId))))
        ).map((r) => r.userId),
      )
    : new Set<string>();

  // Self-heal: if a summary was produced offline but an AI provider is now configured, upgrade it in the background.
  if (summary && summary.source !== "ai" && aiProvidersConfigured().length) {
    after(() => refreshProductReviews(product.id).catch(() => undefined));
  }

  const mine = user ? reviewRows.find((r) => r.userId === user.id) : undefined;
  const dist = [5, 4, 3, 2, 1].map((s) => ({ s, n: reviewRows.filter((r) => r.rating === s).length }));
  const needed = Math.max(0, SUMMARY_MIN_REVIEWS - reviewRows.length);
  const tags = product.tags.filter((t) => !t.startsWith("kind:"));
  const catLabel = categoryLabel(product.category);
  const isAi = summary?.source === "ai";

  return (
    <div>
      {/* ------------------------------------------------------------ buy */}
      <div className="mx-auto w-full max-w-[1240px] px-5 sm:px-6">
        <nav aria-label="Breadcrumb" className="t-small flex items-center gap-1 pt-4 text-ink-2 sm:pt-6">
          <Link href="/shop" className="rounded-md py-1 transition-colors hover:text-ink">
            Shop
          </Link>
          <ChevronRight size={13} className="shrink-0 text-ink-3" aria-hidden />
          <Link href={`/shop?category=${product.category}`} className="rounded-md py-1 transition-colors hover:text-ink">
            {catLabel}
          </Link>
          <ChevronRight size={13} className="shrink-0 text-ink-3" aria-hidden />
          <span className="truncate text-ink" aria-current="page">
            {product.brand}
          </span>
        </nav>

        <div className="mt-3 grid gap-7 sm:mt-5 lg:grid-cols-[minmax(0,1.12fr)_minmax(0,0.88fr)] lg:gap-16">
          <div className="lg:sticky lg:top-[calc(var(--hdr,72px)+16px)] lg:self-start">
            <div className={`grain relative aspect-square animate-fade-up overflow-hidden rounded-[32px] bg-[var(--pg-tint)] ${pigmentClass(product.category)}`}>
              <ProductImage src={product.imageUrl} alt={`${product.brand} ${product.name}`} sizes="(min-width: 1024px) 680px, 100vw" priority />
            </div>
          </div>

          <div className="min-w-0 lg:pt-6">
            <div className="animate-fade-up [animation-delay:80ms]">
              <p className="text-[15px] font-medium text-ink-2">
                {product.brand} <span className="font-normal text-ink-3">· {catLabel}</span>
              </p>
              <h1 className="t-display mt-2 !text-[clamp(34px,4.2vw,58px)]" data-testid="product-name">
                {product.name}
              </h1>
              <a href="#reviews" className="group mt-3 inline-flex min-h-8 items-center gap-2 text-[14px] text-ink-2">
                <Stars value={product.ratingAvg} size={14} />
                <span data-tabular data-testid="rating-summary" className="group-hover:text-link group-hover:underline group-hover:underline-offset-2">
                  {product.reviewCount ? `${product.ratingAvg.toFixed(1)} out of 5 · ${product.reviewCount} review${product.reviewCount === 1 ? "" : "s"}` : "No reviews yet"}
                </span>
              </a>

              <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2">
                <span className="text-[34px] font-semibold leading-none" data-tabular data-testid="product-price">
                  {formatINR(product.price)}
                </span>
                <StockBadge stock={product.stock} />
                {!product.isActive && <span className="rounded-full bg-ink/[0.08] px-2.5 py-1 text-[12px] font-semibold text-ink">Hidden from shop</span>}
              </div>
              <p className="t-micro mt-2 text-ink-3">Inclusive of all taxes</p>
            </div>

            <div className="mt-7 animate-fade-up [animation-delay:160ms]">
              <BuyBox productId={product.id} price={product.price} stock={product.stock} name={product.name} />
            </div>

            <ul className="mt-6 animate-fade-up divide-y divide-hair border-y border-hair [animation-delay:240ms]">
              <ServiceRow icon={<Truck size={20} strokeWidth={1.8} />} title={`Free delivery over ${formatINR(FREE_SHIPPING_MIN)}`}>
                Orders under {formatINR(FREE_SHIPPING_MIN)} ship for {formatINR(SHIPPING_FEE)}.
              </ServiceRow>
              <ServiceRow icon={<Tag size={20} strokeWidth={1.8} />} title="Name labels available at checkout">
                Printed with a name of your choice, {formatINR(LABEL_FEE)} per order.
              </ServiceRow>
              <ServiceRow icon={<ShieldCheck size={20} strokeWidth={1.8} />} title="Secure simulated checkout">
                A demo payment step. No real money is ever charged.
              </ServiceRow>
            </ul>

            <Reveal className="mt-10">
              <h2 className="text-[21px] font-semibold tracking-[-0.02em]">About this item</h2>
              <p className="mt-3 max-w-[62ch] text-[17px] leading-[1.6] text-ink-2">{product.description}</p>
              {tags.length > 0 && (
                <div className="mt-5 flex flex-wrap gap-2">
                  {tags.map((t) => {
                    const words = t.replace(/-/g, " ");
                    return (
                      <Link key={t} href={`/shop?q=${encodeURIComponent(words)}`} className="pill min-h-9">
                        {words.charAt(0).toUpperCase() + words.slice(1)}
                      </Link>
                    );
                  })}
                </div>
              )}
            </Reveal>
          </div>
        </div>
      </div>

      {/* ------------------------------------------------------------ reviews */}
      <section id="reviews" className="mt-20 scroll-mt-28 sm:mt-28" aria-labelledby="reviews-heading">
        <div className="mx-auto w-full max-w-[1240px] px-5 sm:px-6">
          <Reveal>
            <h2 id="reviews-heading" className="t-headline">
              Ratings and reviews
            </h2>
          </Reveal>

          <div className="mt-8 grid gap-5 sm:mt-10 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)] lg:items-start lg:gap-x-14">
            {/* Left rail: overview + form. On phones it dissolves (display: contents) so the form can follow the reviews. */}
            <div className="contents lg:col-start-1 lg:row-start-1 lg:block lg:space-y-5 lg:[@media(min-height:860px)]:sticky lg:[@media(min-height:860px)]:top-[76px]">
              <Reveal className="order-1">
                <div className="rounded-[28px] bg-tile p-6 sm:p-7">
                  <div className="flex items-end gap-4">
                    <span className="text-[64px] font-semibold leading-[0.9] tracking-[-0.045em]" data-tabular>
                      {product.reviewCount ? product.ratingAvg.toFixed(1) : "–"}
                    </span>
                    <div className="pb-1">
                      <Stars value={product.ratingAvg} size={17} />
                      <p className="t-small mt-1 text-ink-2" data-tabular>
                        {product.reviewCount ? `out of 5 · ${product.reviewCount} review${product.reviewCount === 1 ? "" : "s"}` : "No ratings yet"}
                      </p>
                    </div>
                  </div>
                  <div className="mt-6">
                    <PdpRatingBars dist={dist} total={reviewRows.length} />
                  </div>
                </div>
              </Reveal>
              <Reveal className="order-3" delay={0.1}>
                <ReviewForm
                  key={mine ? `${mine.id}-${mine.title}` : "new"}
                  productId={product.id}
                  existing={mine ? { rating: mine.rating, title: mine.title, body: mine.body } : null}
                  loggedIn={Boolean(user)}
                  loginHref={`/login?redirect=${encodeURIComponent(`/products/${product.slug}#reviews`)}`}
                />
              </Reveal>
            </div>

            {/* Summary + list */}
            <div className="order-2 min-w-0 space-y-5 lg:col-start-2 lg:row-start-1">
              <Reveal delay={0.05}>
                {summary ? (
                  isAi ? (
                    <div className="relative isolate" data-testid="ai-summary">
                      <div aria-hidden className="absolute inset-x-8 inset-y-6 -z-10 animate-glow rounded-[28px] bg-cobalt opacity-30 blur-3xl" />
                      <div className="ai-ring grain overflow-hidden rounded-[28px] bg-night/95 p-6 text-canvas backdrop-blur-xl sm:p-8">
                        <div className="flex items-center gap-3">
                          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[12px] bg-cobalt text-white">
                            <Sparkles size={16} strokeWidth={2.2} />
                          </span>
                          <h3 className="text-[24px] font-medium tracking-[-0.02em] text-canvas">Customers say</h3>
                        </div>
                        <SummaryBody text={summary.summary} tags={summary.tags} chipClass="bg-cobalt/15 !text-cobalt-soft ring-1 ring-inset ring-cobalt/30" dark />
                        <p className="t-micro mt-6 flex flex-wrap items-center gap-x-3 gap-y-0.5 border-t border-night-line pt-4 font-mono text-canvas/55" data-testid="ai-summary-label">
                          <span className="inline-flex items-center gap-1.5">
                            <Sparkles size={12} className="shrink-0 text-cobalt-soft" aria-hidden />
                            AI-generated from customer reviews
                          </span>
                          <span>Based on {summary.reviewCount} reviews</span>
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-[28px] bg-tile p-6 sm:p-8" data-testid="ai-summary">
                      <div className="flex items-center gap-3">
                        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-paper text-ink-2 shadow-[0_1px_2px_rgb(0_0_0/0.06)]">
                          <MessageSquareText size={15} strokeWidth={2} />
                        </span>
                        <h3 className="text-[21px] font-semibold tracking-[-0.02em]">Customers say</h3>
                      </div>
                      <SummaryBody text={summary.summary} tags={summary.tags} chipClass="bg-paper" />
                      <p className="t-micro mt-6 border-t border-black/[0.08] pt-4 text-ink-3" data-testid="ai-summary-label">
                        Summarised automatically from customer reviews (AI offline — upgrades to an AI summary when available)
                        <span className="mt-0.5 block">Based on {summary.reviewCount} reviews</span>
                      </p>
                    </div>
                  )
                ) : (
                  <div className="rounded-[28px] border border-dashed border-black/[0.14] p-6 sm:p-7" data-testid="ai-summary-pending">
                    <div className="flex items-start gap-4">
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-tile">
                        <Sparkles size={17} className="text-[#2b59ff]" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-[17px] font-semibold tracking-[-0.016em]">A summary is on its way.</p>
                        <p className="t-small mt-1 text-ink-2">
                          {needed > 0
                            ? `${needed} more review${needed === 1 ? "" : "s"} and we'll write an AI “Customers say” summary here.`
                            : "Summary coming soon."}
                        </p>
                        <div className="mt-4 flex max-w-[220px] gap-1.5" aria-hidden>
                          {Array.from({ length: SUMMARY_MIN_REVIEWS }).map((_, i) => (
                            <span
                              key={i}
                              className={
                                i < reviewRows.length ? "h-1 flex-1 rounded-full bg-linear-to-r from-[#2b59ff] via-[#2b59ff] to-[#5b7bff]" : "h-1 flex-1 rounded-full bg-black/[0.08]"
                              }
                            />
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </Reveal>

              <ul className="space-y-4" data-testid="review-list">
                {reviewRows.length === 0 && (
                  <li className="rounded-[24px] px-6 py-10 text-center text-ink-2 shadow-[inset_0_0_0_1px_var(--color-hair)]">No reviews yet. Be the first to share how it writes.</li>
                )}
                {reviewRows.map((r, i) => (
                  <li key={r.id} data-testid="review">
                    <Reveal delay={Math.min(i, 4) * 0.05} y={16}>
                      <article className="rounded-[24px] bg-paper p-6 shadow-[inset_0_0_0_1px_var(--color-hair)]">
                        <div className="flex items-center justify-between gap-3">
                          <Stars value={r.rating} size={14} />
                          <time className="t-micro text-ink-3" dateTime={r.createdAt.toISOString()}>
                            {r.createdAt.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                          </time>
                        </div>
                        <h3 className="mt-3 text-[17px] font-semibold leading-snug tracking-[-0.016em]">{r.title}</h3>
                        <p className="mt-1.5 text-[15px] leading-[1.6] text-ink-2">{r.body}</p>
                        <div className="t-small mt-4 flex flex-wrap items-center gap-x-2.5 gap-y-1">
                          <span aria-hidden className="grid h-7 w-7 place-items-center rounded-full bg-tile text-[12px] font-semibold text-ink-2">
                            {r.author.trim().charAt(0).toUpperCase()}
                          </span>
                          <span className="font-medium text-ink">{r.author}</span>
                          {buyerIds.has(r.userId) && (
                            <span className="inline-flex items-center gap-1 font-medium text-success">
                              <BadgeCheck size={14} strokeWidth={2.2} aria-hidden />
                              Verified purchase
                            </span>
                          )}
                        </div>
                      </article>
                    </Reveal>
                  </li>
                ))}
              </ul>
            </div>

          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------ related */}
      {related.length > 0 && (
        <section className="mt-20 sm:mt-28" aria-labelledby="related">
          <div className="mx-auto w-full max-w-[1240px] px-5 sm:px-6">
            <Reveal className="flex flex-wrap items-end justify-between gap-x-8 gap-y-2">
              <h2 id="related" className="t-headline">
                More in {catLabel}
              </h2>
              <Link href={`/shop?category=${product.category}`} className="link link-chevron text-[17px]">
                Shop {catLabel}
              </Link>
            </Reveal>
            <div className="no-scrollbar -mx-5 mt-8 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-5 px-5 pb-2 sm:-mx-6 sm:mt-10 sm:scroll-px-6 sm:px-6 lg:mx-0 lg:grid lg:grid-cols-4 lg:gap-6 lg:overflow-visible lg:px-0 lg:pb-0">
              {related.map((p, i) => (
                <Reveal key={p.id} delay={i * 0.06} className="w-[66%] shrink-0 snap-start sm:w-[40%] lg:w-auto">
                  <ProductCard product={p} />
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

function ServiceRow({ icon, title, children }: { icon: ReactNode; title: string; children: ReactNode }) {
  return (
    <li className="flex items-start gap-4 py-4">
      <span className="mt-0.5 shrink-0 text-ink-2" aria-hidden>
        {icon}
      </span>
      <div>
        <p className="text-[15px] font-semibold tracking-[-0.012em]">{title}</p>
        <p className="t-small text-ink-2">{children}</p>
      </div>
    </li>
  );
}

function SummaryBody({ text, tags, chipClass, dark }: { text: string; tags: string[]; chipClass: string; dark?: boolean }) {
  return (
    <>
      <p className={`mt-4 text-[17px] leading-[1.6] ${dark ? "text-canvas/90" : "text-ink"}`} data-testid="ai-summary-text">
        {text}
      </p>
      <ul className="mt-5 flex flex-wrap gap-2" data-testid="ai-summary-tags">
        {tags.map((t) => (
          <li key={t} className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[14px] font-medium text-ink ${chipClass}`}>
            <Check size={13} strokeWidth={2.6} className={dark ? "text-cobalt-soft" : "text-success"} aria-hidden />
            {t}
          </li>
        ))}
      </ul>
    </>
  );
}
