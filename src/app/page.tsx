import { and, count, desc, eq, gt, gte, sql } from "drizzle-orm";
import { PackageCheck, ShieldCheck, Tag, Truck } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { ClassListCarousel } from "@/components/home/class-list-carousel";
import { HomeHero } from "@/components/home/home-hero";
import { KitPrompt } from "@/components/home/kit-prompt";
import { CountUp, Parallax, Reveal, Stagger, StaggerItem } from "@/components/motion";
import { ProductCard } from "@/components/product-card";
import { Container, SectionHead } from "@/components/section";
import { db } from "@/db";
import { products } from "@/db/schema";
import { CATEGORIES } from "@/lib/catalog";
import { formatINR } from "@/lib/money";
import { priceCart } from "@/lib/pricing";
import { cardColumns, getClassListsWithItems } from "@/lib/queries";

const P = (slug: string) => `/products/${slug}.webp`;

const HERO = [
  { src: P("classmate-notebook-single-line-172"), alt: "Classmate notebooks", left: "-3%", top: "20%", width: "33%", depth: 0.5, rotate: -4, z: 1 },
  { src: P("faber-castell-classic-colour-pencils-24"), alt: "Faber-Castell colour pencils", left: "15%", top: "-8%", width: "31%", depth: 0.9, rotate: 3, z: 2, m: { left: "-12%", top: "-6%", width: "66%" } },
  { src: P("camlin-artist-watercolour-cakes-18"), alt: "Camlin watercolour cakes", left: "29%", top: "18%", width: "42%", depth: 1.25, rotate: 0, z: 4, m: { left: "4%", top: "26%", width: "92%" } },
  { src: P("pilot-kakuno-fountain-pen-fine"), alt: "Pilot Kakuno fountain pen", left: "56%", top: "-10%", width: "31%", depth: 0.75, rotate: -3, z: 3, m: { left: "46%", top: "-8%", width: "66%" } },
  { src: P("staedtler-triplus-fineliner-10"), alt: "Staedtler Triplus fineliners", left: "70%", top: "18%", width: "33%", depth: 0.55, rotate: 4, z: 1 },
];

const CATEGORY_ART: Record<string, { image: string; line: string; tone: string }> = {
  writing: { image: "/hero/cat-writing.webp", line: "Fountain pens, gel pens and the pencils that never break.", tone: "pigment-writing" },
  paper: { image: "/hero/cat-paper.webp", line: "Notebooks, sketchbooks and pads that take every ink.", tone: "pigment-paper" },
  art: { image: "/hero/cat-art.webp", line: "Watercolours, pastels, brushes and canvas.", tone: "pigment-art" },
  school: { image: "/hero/cat-school.webp", line: "Geometry, calculators and the everyday essentials.", tone: "pigment-school" },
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
      <HomeHero pieces={HERO} />

      {/* Category bento */}
      <section className="py-16 sm:py-24" aria-labelledby="aisles">
        <Container>
          <Reveal>
            <SectionHead title={<span id="aisles">Shop by category.</span>} lead={`${total} essentials across writing, paper, art and school.`} href="/shop" linkLabel="Shop all products" />
          </Reveal>
          <Stagger className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-6 lg:gap-5">
            {CATEGORIES.map((c, i) => {
              const art = CATEGORY_ART[c.slug];
              const big = i === 0 || i === 3;
              return (
                <StaggerItem key={c.slug} className={big ? "lg:col-span-4" : "lg:col-span-2"}>
                  <Link
                    href={`/shop?category=${c.slug}`}
                    className={`group relative flex h-[400px] flex-col overflow-hidden rounded-[28px] bg-[var(--pg-tint)] ${art.tone} p-7 sm:h-[440px] sm:p-9`}
                  >
                    <div className="relative z-10 max-w-[22rem]">
                      <h3 className="text-[28px] font-semibold tracking-[-0.03em] sm:text-[32px]">{c.label}</h3>
                      <p className="mt-2 text-[15px] text-ink/70 sm:text-[17px]">{art.line}</p>
                      <p className="mt-3 text-[15px] font-medium text-[var(--pg-deep)] group-hover:underline sm:text-[17px]">
                        Shop {countOf(c.slug)} items <span aria-hidden>›</span>
                      </p>
                    </div>
                    <div className={`absolute bottom-0 right-0 h-[56%] w-full sm:h-[66%] ${big ? "lg:h-[78%] lg:w-[62%]" : "lg:w-[92%]"}`}>
                      <Image
                        src={art.image}
                        alt=""
                        fill
                        sizes="(min-width: 1024px) 40vw, 90vw"
                        className="object-contain object-bottom transition-transform duration-[900ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]"
                      />
                    </div>
                  </Link>
                </StaggerItem>
              );
            })}
          </Stagger>
        </Container>
      </section>

      {/* AI Kit Builder */}
      <section className="px-3 sm:px-4" aria-labelledby="ai-title">
        <div className="relative mx-auto max-w-[1440px] overflow-hidden rounded-[32px] bg-night px-5 pb-0 pt-20 text-white sm:rounded-[40px] sm:pt-28">
          <div aria-hidden className="pointer-events-none absolute left-1/2 top-[-30%] h-[600px] w-[900px] -translate-x-1/2 rounded-full opacity-40 blur-[120px] [background:radial-gradient(closest-side,#3a2fe6,transparent),radial-gradient(closest-side,#ee3f72,transparent)]" />
          <Reveal className="relative text-center">
            <p className="inline-flex items-center gap-2 text-[17px] font-semibold">
              <span className="ai-text-dark">AI Kit Builder</span>
            </p>
            <h2 id="ai-title" className="t-display mx-auto mt-3 max-w-[820px]">
              Describe it. We&apos;ll build the kit.
            </h2>
            <p className="mx-auto mt-5 max-w-[600px] text-[19px] leading-[1.45] text-white/70 sm:text-[21px]">
              Tell us who it&apos;s for and your budget. InkWell picks in-stock items, explains every choice, and adds the whole kit to your cart in one tap.
            </p>
          </Reveal>
          <Reveal delay={0.1} className="relative mt-10">
            <KitPrompt />
          </Reveal>
          <Parallax distance={40} className="relative mx-auto mt-8 aspect-[4/3] w-full max-w-[760px] sm:mt-4">
            <Image src="/hero/ai-kit.webp" alt="A kit of stationery picked by the AI Kit Builder" fill sizes="(min-width: 768px) 760px, 100vw" className="object-contain object-bottom" />
          </Parallax>
        </div>
      </section>

      {/* Class lists */}
      <section className="py-20 sm:py-28" aria-labelledby="lists-title">
        <Container>
          <Reveal>
            <SectionHead
              title={<span id="lists-title">Class lists. The whole school list in one tap.</span>}
              lead="Curated kits for Class 5, Class 8, Class 10 boards and college sketching."
              href="/class-lists"
              linkLabel="Compare all lists"
            />
          </Reveal>
        </Container>
        <Reveal delay={0.08} className="mt-10">
          <ClassListCarousel lists={listCards} />
        </Reveal>
      </section>

      {/* Bulk pricing story */}
      <section className="bg-saffron-tint py-20 sm:py-28" aria-labelledby="bulk-title">
        <Container>
          <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
            <Reveal>
              <h2 id="bulk-title" className="t-display">
                Buy more.
                <br />
                Save more.
              </h2>
              <p className="t-lead mt-5 max-w-[520px]">
                Set any item to 10 or more and that line is automatically 10% off — in your cart, at checkout and on your receipt. No codes. No catch.
              </p>
              <div className="mt-10 flex items-end gap-4">
                <CountUp to={10} suffix="%" className="text-[88px] font-bold leading-none tracking-[-0.05em] text-accent sm:text-[112px]" />
                <p className="pb-3 text-[17px] font-medium leading-snug text-ink-2">
                  off every line
                  <br />
                  of 10 or more
                </p>
              </div>
            </Reveal>
            <Reveal delay={0.1}>
              <div className="rounded-[28px] bg-white p-7 shadow-[var(--shadow-card)] sm:p-9" data-tabular>
                <div className="flex items-center gap-4">
                  <span className="relative h-16 w-16 shrink-0 overflow-hidden rounded-[16px] bg-saffron-tint">
                    <Image src={P("classmate-notebook-single-line-172")} alt="" fill sizes="64px" className="object-cover" />
                  </span>
                  <div>
                    <p className="text-[17px] font-semibold">Classmate Notebook</p>
                    <p className="text-[14px] text-ink-2">Single line, 172 pages</p>
                  </div>
                </div>
                <dl className="mt-7 space-y-3 text-[17px]">
                  <div className="flex justify-between">
                    <dt className="text-ink-2">10 × {formatINR(6200)}</dt>
                    <dd className="text-ink-3 line-through">{formatINR(62000)}</dd>
                  </div>
                  <div className="flex justify-between text-success">
                    <dt>Bulk savings, 10%</dt>
                    <dd>−{formatINR(6200)}</dd>
                  </div>
                  <div className="flex justify-between border-t border-hair pt-4 text-[21px] font-semibold tracking-[-0.02em]">
                    <dt>You pay</dt>
                    <dd>{formatINR(55800)}</dd>
                  </div>
                </dl>
              </div>
            </Reveal>
          </div>

          <Stagger className="mt-16 grid gap-4 sm:mt-20 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { icon: Truck, title: "Free delivery", body: "On every order over ₹499, anywhere in India.", tone: "pigment-writing" },
              { icon: Tag, title: "Name labels", body: "36 waterproof printed labels for ₹99.", tone: "pigment-art" },
              { icon: PackageCheck, title: "Stock you can trust", body: "Live inventory. If it's in your cart, it's on the shelf.", tone: "pigment-school" },
              { icon: ShieldCheck, title: "Secure checkout", body: "A simulated test checkout — no real money is charged.", tone: "pigment-paper" },
            ].map((f) => (
              <StaggerItem key={f.title} className={`rounded-[24px] bg-white p-6 ${f.tone}`}>
                <span className="grid h-11 w-11 place-items-center rounded-full bg-[var(--pg-tint)] text-[var(--pg-deep)]">
                  <f.icon size={22} strokeWidth={1.8} />
                </span>
                <p className="mt-4 text-[17px] font-semibold">{f.title}</p>
                <p className="mt-1 text-[15px] text-ink-2">{f.body}</p>
              </StaggerItem>
            ))}
          </Stagger>
        </Container>
      </section>

      {/* Bestsellers */}
      <section className="py-20 sm:py-28" aria-labelledby="loved">
        <Container>
          <Reveal>
            <SectionHead title={<span id="loved">Loved by students and artists.</span>} href="/shop?sort=rating" linkLabel="See top rated" />
          </Reveal>
          <Stagger className="mt-10 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-5 lg:grid-cols-4">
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
          <Reveal>
            <SectionHead title={<span id="new">New on the shelves.</span>} href="/shop?sort=newest" linkLabel="Shop new arrivals" />
          </Reveal>
          <Stagger className="mt-10 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-5 lg:grid-cols-4">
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
