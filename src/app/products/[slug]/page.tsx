import { and, desc, eq, inArray, ne } from "drizzle-orm";
import { ChevronRight, Sparkles } from "lucide-react";
import type { Metadata } from "next";
import { after } from "next/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BuyBox } from "@/components/buy-box";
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

  return (
    <div className="mx-auto max-w-[76rem] px-5 pt-8">
      <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-sm text-[color:var(--color-graphite)]">
        <Link href="/shop" className="hover:underline">
          Shop
        </Link>
        <ChevronRight size={14} />
        <Link href={`/shop?category=${product.category}`} className="hover:underline">
          {categoryLabel(product.category)}
        </Link>
        <ChevronRight size={14} />
        <span className="truncate text-[color:var(--color-ink)]">{product.brand}</span>
      </nav>

      <div className="mt-6 grid gap-8 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14">
        <div className="lg:sticky lg:top-24 lg:self-start">
          <div className="paper-card relative aspect-square overflow-hidden">
            <ProductImage src={product.imageUrl} alt={`${product.brand} ${product.name}`} sizes="(min-width: 1024px) 50vw, 100vw" priority />
          </div>
        </div>

        <div>
          <p className="font-semibold text-[color:var(--color-graphite)]">
            {product.brand} <span className="font-normal text-[color:var(--color-faint)]">· {categoryLabel(product.category)}</span>
          </p>
          <h1 className="mt-2 text-[2.2rem] leading-[1.15] sm:text-[2.6rem]" data-testid="product-name">
            {product.name}
          </h1>
          <a href="#reviews" className="mt-3 inline-flex items-center gap-2 text-sm hover:underline">
            <Stars value={product.ratingAvg} size={16} />
            <span data-tabular data-testid="rating-summary">
              {product.reviewCount ? `${product.ratingAvg.toFixed(1)} out of 5 · ${product.reviewCount} review${product.reviewCount === 1 ? "" : "s"}` : "No reviews yet"}
            </span>
          </a>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <span className="text-[2rem] font-semibold leading-none" data-tabular data-testid="product-price">
              {formatINR(product.price)}
            </span>
            <StockBadge stock={product.stock} />
            {!product.isActive && <span className="rounded-full bg-[color:var(--color-ink)]/10 px-2.5 py-1 text-xs font-semibold">Hidden from shop</span>}
          </div>
          <p className="mt-1 text-xs text-[color:var(--color-faint)]">Inclusive of all taxes</p>

          <div className="mt-6">
            <BuyBox productId={product.id} price={product.price} stock={product.stock} name={product.name} />
          </div>

          <div className="mt-8 border-t border-[color:var(--color-ink)]/10 pt-6">
            <h2 className="text-xl">About this item</h2>
            <p className="mt-2 max-w-[62ch] text-[1.0625rem] leading-relaxed text-[color:var(--color-ink-soft)]">{product.description}</p>
            {product.tags.filter((t) => !t.startsWith("kind:")).length > 0 && (
              <div className="mt-4 flex flex-wrap gap-2">
                {product.tags
                  .filter((t) => !t.startsWith("kind:"))
                  .map((t) => (
                    <Link key={t} href={`/shop?q=${encodeURIComponent(t.replace(/-/g, " "))}`} className="chip !py-1 text-[0.8125rem]">
                      {t.replace(/-/g, " ")}
                    </Link>
                  ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Reviews */}
      <section id="reviews" className="mt-20 scroll-mt-24" aria-labelledby="reviews-heading">
        <h2 id="reviews-heading" className="text-[2rem]">
          Reviews
        </h2>
        <div className="mt-6 grid gap-8 lg:grid-cols-[0.9fr_1.1fr]">
          <div className="space-y-5">
            {summary ? (
              <div className="relative overflow-hidden rounded-[20px] bg-[color:var(--color-ink)] p-6 text-[color:var(--color-paper)]" data-testid="ai-summary">
                <p className="font-display text-2xl">Customers say</p>
                <p className="mt-3 leading-relaxed text-white/90" data-testid="ai-summary-text">
                  {summary.summary}
                </p>
                <ul className="mt-4 flex flex-wrap gap-2" data-testid="ai-summary-tags">
                  {summary.tags.map((t) => (
                    <li key={t} className="rounded-full bg-white/12 px-3 py-1 text-sm">
                      {t}
                    </li>
                  ))}
                </ul>
                <p className="mt-5 flex items-start gap-1.5 text-xs leading-relaxed text-white/60" data-testid="ai-summary-label">
                  <Sparkles size={13} className="mt-0.5 shrink-0" />
                  <span>
                    {summary.source === "ai"
                      ? "AI-generated from customer reviews"
                      : "Summarised automatically from customer reviews (AI offline — upgrades to an AI summary when available)"}
                    <span className="block text-white/45">Based on {summary.reviewCount} reviews</span>
                  </span>
                </p>
              </div>
            ) : (
              <div className="rounded-[20px] border border-dashed border-[color:var(--color-ink)]/20 p-5 text-sm text-[color:var(--color-graphite)]" data-testid="ai-summary-pending">
                <Sparkles size={16} className="mb-2 text-[color:var(--color-cobalt)]" />
                {needed > 0
                  ? `${needed} more review${needed === 1 ? "" : "s"} and we'll write an AI “Customers say” summary here.`
                  : "Summary coming soon."}
              </div>
            )}

            <div className="paper-card p-5">
              <div className="flex items-center gap-4">
                <span className="font-display text-5xl" data-tabular>
                  {product.reviewCount ? product.ratingAvg.toFixed(1) : "–"}
                </span>
                <div>
                  <Stars value={product.ratingAvg} size={18} />
                  <p className="mt-1 text-sm text-[color:var(--color-graphite)]" data-tabular>
                    {product.reviewCount} review{product.reviewCount === 1 ? "" : "s"}
                  </p>
                </div>
              </div>
              <ul className="mt-4 space-y-1.5">
                {dist.map((d) => (
                  <li key={d.s} className="flex items-center gap-3 text-sm" data-tabular>
                    <span className="w-8">{d.s} ★</span>
                    <span className="h-2 flex-1 overflow-hidden rounded-full bg-[color:var(--color-ink)]/8">
                      <span className="block h-full rounded-full bg-[color:var(--color-ochre)]" style={{ width: `${reviewRows.length ? (d.n / reviewRows.length) * 100 : 0}%` }} />
                    </span>
                    <span className="w-6 text-right text-[color:var(--color-graphite)]">{d.n}</span>
                  </li>
                ))}
              </ul>
            </div>

            <ReviewForm
              key={mine ? `${mine.id}-${mine.title}` : "new"}
              productId={product.id}
              existing={mine ? { rating: mine.rating, title: mine.title, body: mine.body } : null}
              loggedIn={Boolean(user)}
              loginHref={`/login?redirect=${encodeURIComponent(`/products/${product.slug}#reviews`)}`}
            />
          </div>

          <ul className="space-y-4" data-testid="review-list">
            {reviewRows.length === 0 && <li className="text-[color:var(--color-graphite)]">No reviews yet. Be the first to share how it writes.</li>}
            {reviewRows.map((r) => (
              <li key={r.id} className="paper-card p-5" data-testid="review">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <Stars value={r.rating} size={15} />
                  <p className="font-semibold">{r.title}</p>
                </div>
                <p className="mt-2 leading-relaxed text-[color:var(--color-ink-soft)]">{r.body}</p>
                <p className="mt-3 text-xs text-[color:var(--color-graphite)]">
                  {r.author}
                  {buyerIds.has(r.userId) && <span className="ml-2 font-semibold text-[color:var(--color-viridian)]">Verified purchase</span>}
                  <span className="ml-2">{r.createdAt.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</span>
                </p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {related.length > 0 && (
        <section className="mt-20" aria-labelledby="related">
          <h2 id="related" className="text-[2rem]">
            More in {categoryLabel(product.category)}
          </h2>
          <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
