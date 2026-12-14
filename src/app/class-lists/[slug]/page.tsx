import { ChevronLeft, PackageCheck, Tag, Truck } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AddClassListButton } from "@/components/class-list-actions";
import { GradePill, ItemStock } from "@/components/class-list-browser";
import { ClassListBuyBar } from "@/components/class-list-buybar";
import { Reveal } from "@/components/motion";
import { ProductImage } from "@/components/product-image";
import { Container } from "@/components/section";
import { formatINR } from "@/lib/money";
import { priceCart, priceLine } from "@/lib/pricing";
import { getClassListsWithItems } from "@/lib/queries";
import { isStream, STREAMS, type Stream } from "@/lib/streams";
import { StreamSwitcher } from "@/components/stream-switcher";

async function getList(slug: string) {
  const all = await getClassListsWithItems();
  const list = all.find((l) => l.slug === slug) ?? null;
  // For each stream, the kit to open when a shopper switches stream (same kit if it already matches).
  const targets: Partial<Record<Stream, string>> = {};
  for (const s of STREAMS) {
    const same = list?.stream === s.value ? list : null;
    const first = all.find((l) => l.stream === s.value);
    if (same ?? first) targets[s.value] = (same ?? first)!.slug;
  }
  return list ? Object.assign(list, { targets }) : null;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const l = await getList((await params).slug);
  return { title: l ? l.name : "Class list" };
}

export default async function ClassListPage({ params }: { params: Promise<{ slug: string }> }) {
  const list = await getList((await params).slug);
  if (!list) notFound();
  const items = list.items.filter((i) => i.isActive);
  const t = priceCart(items.map((i) => ({ unitPrice: i.product.price, quantity: i.quantity })));
  const short = items.filter((i) => i.product.stock < i.quantity).length;

  return (
    <>
      <ClassListBuyBar targetId="class-list-cta" classListId={list.id} name={list.name} price={formatINR(t.merchandiseTotal)} />

      <Container className="pt-4 sm:pt-8">
        <Link href={list.stream ? `/class-lists?stream=${list.stream}#college` : "/class-lists"} className="-ml-1 inline-flex min-h-11 items-center gap-0.5 rounded-full pr-2 text-[14px] text-ink-2 transition hover:text-ink">
          <ChevronLeft size={17} aria-hidden /> {list.stream ? "All college kits" : "All class lists"}
        </Link>

        <div className="mt-3 grid gap-8 sm:mt-6 lg:grid-cols-[1.1fr_1fr] lg:items-center lg:gap-16">
          <Reveal y={16}>
            <div className="relative aspect-square overflow-hidden rounded-[28px] bg-tile sm:aspect-[4/3] lg:aspect-square">
              <Image src={list.imageUrl} alt={`Items in the ${list.name}`} fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-contain p-4 sm:p-8" priority />
            </div>
          </Reveal>

          <Reveal delay={0.08}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <GradePill>{list.gradeLabel}</GradePill>
              {isStream(list.stream) && <StreamSwitcher current={list.stream} targets={list.targets} />}
            </div>
            <h1 className="t-headline mt-3" data-testid="class-list-name">
              {list.name}
            </h1>
            <p className="mt-4 max-w-[34rem] text-[17px] leading-[1.5] text-ink-2 sm:text-[19px]">{list.description}</p>

            <div className="mt-8 border-t border-hair pt-6" data-tabular>
              <p className="text-[32px] font-semibold leading-none tracking-[-0.03em]">{formatINR(t.merchandiseTotal)}</p>
              <p className="mt-2 text-[15px] text-ink-2">
                {items.length} products · {t.itemCount} pieces
              </p>
              {t.bulkDiscount > 0 && <p className="mt-0.5 text-[15px] font-medium text-success">Includes {formatINR(t.bulkDiscount)} in bulk savings</p>}
            </div>

            <div id="class-list-cta" className="mt-6">
              <AddClassListButton classListId={list.id} className="btn-lg w-full sm:w-auto sm:min-w-[300px]" />
            </div>

            <ul className="mt-7 space-y-3 text-[14px] leading-snug text-ink-2">
              <li className="flex items-start gap-3">
                <PackageCheck size={18} strokeWidth={1.8} className="mt-px shrink-0 text-ink" aria-hidden />
                {short > 0
                  ? `${short} item${short > 1 ? "s are" : " is"} short on stock. The rest is added, and we'll tell you exactly what was skipped.`
                  : "Everything on this list is in stock today. If that changes, we skip it and tell you exactly which items."}
              </li>
              <li className="flex items-start gap-3">
                <Truck size={18} strokeWidth={1.8} className="mt-px shrink-0 text-ink" aria-hidden />
                Free delivery on orders over ₹499.
              </li>
              <li className="flex items-start gap-3">
                <Tag size={18} strokeWidth={1.8} className="mt-px shrink-0 text-ink" aria-hidden />
                Add a printed name label in your cart.
              </li>
            </ul>
          </Reveal>
        </div>

        <section className="mt-20 sm:mt-32" aria-labelledby="kit-contents">
          <Reveal className="flex flex-wrap items-end justify-between gap-x-8 gap-y-2">
            <h2 id="kit-contents" className="t-headline">
              What&apos;s in the kit.
            </h2>
            <p className="text-[17px] text-ink-2" data-tabular>
              {items.length} products · {t.itemCount} pieces
            </p>
          </Reveal>

          <ul className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 sm:mt-10 sm:grid-cols-3 sm:gap-x-5 lg:grid-cols-4" data-testid="class-list-items">
            {items.map((i, idx) => {
              const p = priceLine(i.product.price, i.quantity);
              return (
                <Reveal as="li" key={i.product.id} delay={(idx % 4) * 0.06}>
                  <Link href={`/products/${i.product.slug}`} className="group block">
                    <div className="relative aspect-square overflow-hidden rounded-[24px] bg-tile">
                      <ProductImage
                        src={i.product.imageUrl}
                        alt={`${i.product.brand} ${i.product.name}`}
                        sizes="(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
                        className="mix-blend-multiply transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.045]"
                      />
                      {i.quantity > 1 && (
                        <span className="absolute left-3 top-3 rounded-full bg-white/85 px-2.5 py-1 text-[12px] font-semibold text-ink backdrop-blur-xl" data-tabular>
                          × {i.quantity}
                        </span>
                      )}
                    </div>
                    <div className="px-1 pt-4">
                      <p className="text-[13px] text-ink-2">{i.product.brand}</p>
                      <h3 className="mt-0.5 line-clamp-2 text-[16px] font-semibold leading-snug tracking-[-0.016em] sm:text-[17px]">{i.product.name}</h3>
                      <p className="mt-1.5 text-[15px]" data-tabular>
                        {i.quantity > 1 ? (
                          <>
                            <span className="text-ink-2">
                              {i.quantity} × {formatINR(i.product.price)}
                            </span>{" "}
                            {formatINR(p.total)}
                          </>
                        ) : (
                          formatINR(p.total)
                        )}
                      </p>
                      {p.bulkApplied && <p className="text-[13px] font-medium text-success">10% bulk saving applied</p>}
                      <ItemStock stock={i.product.stock} quantity={i.quantity} className="mt-1" />
                    </div>
                  </Link>
                </Reveal>
              );
            })}
          </ul>
        </section>

        <Reveal className="mt-20 sm:mt-28">
          <div className="flex flex-col items-start gap-6 rounded-[28px] bg-tile px-6 py-9 sm:flex-row sm:items-center sm:justify-between sm:px-10 sm:py-12">
            <div>
              <h2 className="t-title">Ready for the new term.</h2>
              <p className="mt-1.5 text-[17px] text-ink-2" data-tabular>
                {list.name} · {formatINR(t.merchandiseTotal)}
              </p>
            </div>
            <AddClassListButton classListId={list.id} className="btn-lg w-full sm:w-auto" />
          </div>
        </Reveal>
      </Container>
    </>
  );
}
