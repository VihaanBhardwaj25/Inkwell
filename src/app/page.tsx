import { and, count, desc, eq, gt, gte, sql } from "drizzle-orm";
import { PackageCheck, ShieldCheck, Tag, Truck } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { ClassListCarousel } from "@/components/home/class-list-carousel";
import { HomeHero } from "@/components/home/home-hero";
import { KitPrompt } from "@/components/home/kit-prompt";
import { CountUp, MaskReveal, Parallax, Reveal, Stagger, StaggerItem } from "@/components/motion";
import { ProductCard } from "@/components/product-card";
import { Container, SectionHead } from "@/components/section";
import { db } from "@/db";
import { products } from "@/db/schema";
import { CATEGORIES } from "@/lib/catalog";
import { formatINR } from "@/lib/money";
import { priceCart } from "@/lib/pricing";
import { cardColumns, getClassListsWithItems } from "@/lib/queries";

const P = (slug: string) => `/products/${slug}.webp`;

const BRANDS = ["Camlin", "Faber-Castell", "Classmate", "Staedtler", "Pilot", "Kokuyo", "Brustro", "Tombow", "Uni-ball", "Casio", "DOMS", "Apsara", "Navneet", "Cello", "Kangaro"];

const CATEGORY_ART: Record<string, { image: string; line: string; tone: string; span: string; dark?: boolean }> = {
  writing: { image: "/hero/cat-writing.webp", line: "Fountain pens, gel pens and pencils that never break.", tone: "pigment-writing", span: "lg:col-span-4 lg:row-span-2", dark: true },
  paper: { image: "/hero/cat-paper.webp", line: "Notebooks, sketchbooks and pads that take every ink.", tone: "pigment-paper", span: "lg:col-span-2" },
  art: { image: "/hero/cat-art.webp", line: "Watercolours, pastels, brushes and canvas.", tone: "pigment-art", span: "lg:col-span-2" },
  school: { image: "/hero/cat-school.webp", line: "Geometry, calculators and the everyday essentials.", tone: "pigment-school", span: "lg:col-span-6" },
};

export default async function HomePage() {
  const [topRated, newest, counts, lists] = await Promise.all([
    db
      .select(cardColumns)
      .from(products)
      .where(and(eq(products.isActive, true), gte(products.reviewCount, 2)))
      .orderBy(desc(sql`(${products.ratingAvg} * ${products.reviewCount} + 3.8 * 3) / (${products.reviewCount} + 3)`))
      .limit(8),
    db.select(cardColumns).from(products).where(and(eq(products.isActive, true), gt(products.stock, 0))).orderBy(desc(products.createdAt)).limit(4),
    db.select({ category: products.category, n: count() }).from(products).where(eq(products.isActive, true)).groupBy(products.category),
    getClassListsWithItems(),
  ]);
  const countOf = (c: string) => counts.find((x) => x.category === c)?.n ?? 0;
  const total = counts.reduce((s, c) => s + c.n, 0);

  const listCards = lists.map((l) => {
    const items = l.items.filter((i) => i.isActive);
    const t = priceCart(items.map((i) => ({ unitPrice: i.product.price, quantity: i.quantity })));
    return {
      id: l.id,
      slug: l.slug,
      name: l.name,
      gradeLabel: l.gradeLabel,
      description: l.description,
      imageUrl: l.imageUrl,
      pieces: t.itemCount,
      products: items.length,
      total: t.merchandiseTotal,
      savings: t.bulkDiscount,
    };
  });


  return (
    <>
      <HomeHero />

      {/* Brand marquee */}
      <section aria-label="Brands we stock" className="mt-6 overflow-hidden py-4">
        <div className="flex w-max animate-marquee gap-10 pr-10 [mask-image:linear-gradient(90deg,transparent,#000_8%,#000_92%,transparent)] hover:[animation-play-state:paused]">
          {[...BRANDS, ...BRANDS].map((b, i) => (
            <span key={i} className="flex items-center gap-10 whitespace-nowrap font-display text-[30px] font-medium tracking-[-0.03em] text-ink/35 sm:text-[38px]">
              {b}
              <span className="h-2 w-2 rounded-full bg-accent/70" aria-hidden />
            </span>
          ))}
        </div>
      </section>

      {/* Category bento */}
      <section className="py-16 sm:py-24" aria-labelledby="aisles">
        <Container>
          <SectionHead title={<span id="aisles">Four aisles. One desk.</span>} lead={`${total} essentials across writing, paper, art and school, each aisle with its own pigment.`} href="/shop" linkLabel="Shop everything" />
          <Stagger className="mt-12 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6 lg:grid-rows-[300px_300px_260px] lg:gap-4">
            {CATEGORIES.map((c) => {
              const art = CATEGORY_ART[c.slug];
              return (
                <StaggerItem key={c.slug} className={art.span}>
                  <Link
                    href={`/shop?category=${c.slug}`}
                    className={`group relative flex h-[340px] flex-col overflow-hidden rounded-[30px] p-6 transition-shadow duration-500 hover:shadow-[var(--shadow-lift)] sm:p-8 lg:h-full ${art.tone} ${art.dark ? "grain bg-night text-canvas" : "bg-paper shadow-[inset_0_0_0_1px_var(--color-hair)]"}`}
                   
                  >
                    <div
                      aria-hidden
                      className={`pointer-events-none absolute -bottom-1/4 -right-1/4 h-[90%] w-[90%] rounded-full blur-3xl transition-transform duration-700 group-hover:scale-110 ${art.dark ? "bg-[radial-gradient(closest-side,rgb(63_122_128/0.55),transparent)]" : "bg-[radial-gradient(closest-side,var(--pg-tint),transparent)]"}`}
                    />
                    <div className="relative z-10 flex items-start justify-between gap-4">
                      <div className="max-w-[22rem]">
                        <span className={`inline-flex rounded-full px-3 py-1 font-mono text-[12px] ${art.dark ? "bg-canvas/10 text-canvas/80" : "bg-[var(--pg-tint)] text-[var(--pg-deep)]"}`}>
                          {countOf(c.slug)} items
                        </span>
                        <h3 className="mt-4 text-[34px] font-medium leading-none tracking-[-0.035em] sm:text-[42px]">{c.label}</h3>
                        <p className={`mt-3 text-[15px] ${art.dark ? "text-canvas/65" : "text-ink-2"}`}>{art.line}</p>
                      </div>
                      <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-full transition-transform duration-500 group-hover:-rotate-45 ${art.dark ? "bg-accent text-accent-ink" : "bg-night text-canvas"}`}>
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                          <path d="M5 12h14M13 6l6 6-6 6" />
                        </svg>
                      </span>
                    </div>
                    <div className={`absolute bottom-0 right-0 h-[58%] w-full ${c.slug === "writing" ? "lg:h-[72%] lg:w-[78%]" : c.slug === "school" ? "lg:h-full lg:w-[46%]" : "lg:w-[96%]"}`}>
                      <Image
                        src={art.image}
                        alt=""
                        fill
                        sizes="(min-width: 1024px) 40vw, 90vw"
                        className="object-contain object-bottom transition-transform duration-[900ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-2 group-hover:scale-[1.05]"
                      />
                    </div>
                  </Link>
                </StaggerItem>
              );
            })}
          </Stagger>
        </Container>
      </section>

      {/* Class lists spotlight */}
      <section className="bg-tile py-20 sm:py-28" aria-labelledby="lists-title">
        <Container>
          <SectionHead
            title={<span id="lists-title">The whole class list, in one tap.</span>}
            lead="Kits for Class 5, Class 8, Class 10 boards, and college streams: science, commerce and arts. Every line of 10+ is already 10% off."
            href="/class-lists"
            linkLabel="Compare all lists"
          />
        </Container>
        <Reveal delay={0.08} className="mt-12">
          <ClassListCarousel lists={listCards} />
        </Reveal>
      </section>

      {/* AI Kit Builder */}
      <section className="px-2 pt-20 sm:px-3 sm:pt-28" aria-labelledby="ai-title">
        <div className="grain relative mx-auto max-w-[1440px] overflow-hidden rounded-[32px] bg-night px-5 pb-0 pt-20 text-canvas sm:rounded-[44px] sm:pt-28">
          <div aria-hidden className="pointer-events-none absolute left-1/2 top-[-35%] h-[640px] w-[980px] -translate-x-1/2 animate-glow rounded-full bg-[radial-gradient(closest-side,rgb(43_89_255/0.45),transparent)] blur-3xl" />
          <div className="relative text-center">
            <p className="inline-flex items-center gap-2 rounded-full bg-cobalt/15 px-3.5 py-1.5 font-mono text-[13px] text-cobalt-soft ring-1 ring-inset ring-cobalt/30">AI Kit Builder</p>
            <h2 id="ai-title" className="t-display mx-auto mt-5 max-w-[880px]">
              <MaskReveal>Describe it.</MaskReveal>
              <MaskReveal delay={0.08}>We&apos;ll build the kit.</MaskReveal>
            </h2>
            <p className="mx-auto mt-6 max-w-[600px] text-[18px] leading-[1.55] text-canvas/65 sm:text-[20px]">
              Tell us who it&apos;s for and your budget. InkWell picks in-stock items, explains every choice, and adds the whole kit to your cart in one tap.
            </p>
          </div>
          <Reveal delay={0.1} className="relative mt-10">
            <KitPrompt />
          </Reveal>
          <Parallax distance={40} className="relative mx-auto mt-8 aspect-[4/3] w-full max-w-[760px] sm:mt-4">
            <Image src="/hero/ai-kit.webp" alt="A kit of stationery picked by the AI Kit Builder" fill sizes="(min-width: 768px) 760px, 100vw" className="object-contain object-bottom" />
          </Parallax>
        </div>
      </section>

      {/* Bulk pricing story */}
      <section className="py-20 sm:py-28" aria-labelledby="bulk-title">
        <Container>
          <div className="grid items-center gap-12 lg:grid-cols-[1.1fr_1fr] lg:gap-20">
            <div>
              <h2 id="bulk-title" className="t-display">
                <MaskReveal>Buy more.</MaskReveal>
                <MaskReveal delay={0.08}>Save more.</MaskReveal>
              </h2>
              <Reveal>
                <p className="t-lead mt-6 max-w-[520px]">
                  Set any item to 10 or more and that line is automatically 10% off, in your cart, at checkout and on your receipt. No codes.
                </p>
                <div className="mt-10 flex items-end gap-4">
                  <CountUp to={10} suffix="%" className="text-[96px] font-bold leading-none tracking-[-0.06em] text-accent sm:text-[128px]" />
                  <p className="pb-4 font-mono text-[14px] leading-snug text-ink-2">
                    off every line
                    <br />
                    of 10 or more
                  </p>
                </div>
              </Reveal>
            </div>
            <Reveal delay={0.1}>
              <div className="relative rounded-[30px] bg-paper p-7 shadow-[var(--shadow-lift)] sm:p-9">
                <div className="flex items-center gap-4">
                  <span className="relative h-16 w-16 shrink-0 overflow-hidden rounded-[16px] bg-saffron-tint">
                    <Image src={P("classmate-notebook-single-line-172")} alt="" fill sizes="64px" className="object-cover" />
                  </span>
                  <div>
                    <p className="text-[17px] font-semibold">Classmate Notebook</p>
                    <p className="text-[14px] text-ink-2">Single line, 172 pages</p>
                  </div>
                </div>
                <div className="mt-7" aria-hidden>
                  <div className="flex gap-1">
                    {Array.from({ length: 10 }, (_, i) => (
                      <span key={i} className="h-2.5 flex-1 rounded-full bg-accent" style={{ opacity: 0.35 + i * 0.065 }} />
                    ))}
                  </div>
                  <p className="mt-2 font-mono text-[12px] text-ink-3">10 of 10, bulk price unlocked</p>
                </div>
                <dl className="mt-6 space-y-3 text-[16px]" data-tabular>
                  <div className="flex justify-between">
                    <dt className="text-ink-2">10 × {formatINR(6200)}</dt>
                    <dd className="text-ink-3 line-through">{formatINR(62000)}</dd>
                  </div>
                  <div className="flex justify-between text-success">
                    <dt>Bulk savings, 10%</dt>
                    <dd>−{formatINR(6200)}</dd>
                  </div>
                  <div className="flex justify-between border-t border-dashed border-hair-strong pt-4 text-[22px] font-semibold">
                    <dt>You pay</dt>
                    <dd>{formatINR(55800)}</dd>
                  </div>
                </dl>
              </div>
            </Reveal>
          </div>

          <Stagger className="mt-16 grid gap-3 sm:mt-20 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { icon: Truck, title: "Free delivery", body: "On every order over ₹499, anywhere in India.", tone: "pigment-writing" },
              { icon: Tag, title: "Name labels", body: "36 waterproof printed labels for ₹99.", tone: "pigment-art" },
              { icon: PackageCheck, title: "Live stock", body: "If it's in your cart, it's on the shelf.", tone: "pigment-school" },
              { icon: ShieldCheck, title: "Test checkout", body: "A simulated checkout. No real money is charged.", tone: "pigment-paper" },
            ].map((f) => (
              <StaggerItem key={f.title} className={`rounded-[24px] bg-tile p-6 ${f.tone}`}>
                <span className="grid h-11 w-11 place-items-center rounded-full bg-paper text-[var(--pg-deep)]">
                  <f.icon size={21} strokeWidth={1.8} />
                </span>
                <p className="mt-5 text-[17px] font-semibold">{f.title}</p>
                <p className="mt-1 text-[15px] text-ink-2">{f.body}</p>
              </StaggerItem>
            ))}
          </Stagger>
        </Container>
      </section>

      {/* Bestsellers */}
      <section className="pb-20 sm:pb-28" aria-labelledby="loved">
        <Container>
          <SectionHead title={<span id="loved">Loved by students and artists.</span>} href="/shop?sort=rating" linkLabel="See top rated" />
          <Stagger className="mt-12 grid grid-cols-2 gap-x-3 gap-y-10 sm:gap-x-5 lg:grid-cols-4">
            {topRated.map((p, i) => (
              <StaggerItem key={p.id}>
                <ProductCard product={p} priority={i < 2} />
              </StaggerItem>
            ))}
          </Stagger>
        </Container>
      </section>

      <section className="pb-8" aria-labelledby="new">
        <Container>
          <SectionHead title={<span id="new">New on the shelves.</span>} href="/shop?sort=newest" linkLabel="Shop new arrivals" />
          <Stagger className="mt-12 grid grid-cols-2 gap-x-3 gap-y-10 sm:gap-x-5 lg:grid-cols-4">
            {newest.map((p) => (
              <StaggerItem key={p.id}>
                <ProductCard product={p} isNew />
              </StaggerItem>
            ))}
          </Stagger>
        </Container>
      </section>
    </>
  );
}
