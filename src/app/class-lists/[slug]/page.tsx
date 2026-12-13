import { ChevronLeft } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AddClassListButton } from "@/components/class-list-actions";
import { ProductImage } from "@/components/product-image";
import { StockBadge } from "@/components/ui";
import { formatINR } from "@/lib/money";
import { priceCart, priceLine } from "@/lib/pricing";
import { getClassListsWithItems } from "@/lib/queries";

async function getList(slug: string) {
  return (await getClassListsWithItems()).find((l) => l.slug === slug) ?? null;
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

  return (
    <div className="mx-auto max-w-[76rem] px-5 pt-8">
      <Link href="/class-lists" className="inline-flex items-center gap-1 text-sm font-medium text-[color:var(--color-graphite)] hover:text-[color:var(--color-ink)]">
        <ChevronLeft size={16} /> All class lists
      </Link>
      <div className="mt-5 grid gap-8 lg:grid-cols-[1fr_1fr] lg:items-center">
        <div className="paper-card relative aspect-[4/3] overflow-hidden">
          <Image src={list.imageUrl} alt={`Items in the ${list.name}`} fill sizes="(min-width:1024px) 50vw, 100vw" className="object-cover" priority />
        </div>
        <div>
          <p className="font-[family-name:var(--font-hand)] text-xl text-[color:var(--color-cobalt)]">{list.gradeLabel}</p>
          <h1 className="text-[2.6rem] leading-tight" data-testid="class-list-name">{list.name}</h1>
          <p className="mt-3 max-w-[55ch] text-[color:var(--color-ink-soft)]">{list.description}</p>
          <div className="mt-6 flex items-baseline gap-3" data-tabular>
            <span className="text-3xl font-semibold">{formatINR(t.merchandiseTotal)}</span>
            <span className="text-[color:var(--color-graphite)]">{items.length} products · {t.itemCount} pieces</span>
          </div>
          {t.bulkDiscount > 0 && <p className="mt-1 text-sm font-semibold text-[color:var(--color-viridian)]">Includes {formatINR(t.bulkDiscount)} in bulk savings</p>}
          <AddClassListButton classListId={list.id} className="mt-6 w-full sm:w-auto" />
          <p className="mt-3 text-sm text-[color:var(--color-graphite)]">Anything short on stock is skipped, and we&apos;ll tell you exactly which items.</p>
        </div>
      </div>

      <h2 className="mt-16 text-[2rem]">What&apos;s inside</h2>
      <ul className="mt-6 grid gap-3 sm:grid-cols-2" data-testid="class-list-items">
        {items.map((i) => {
          const p = priceLine(i.product.price, i.quantity);
          return (
            <li key={i.product.id} className="paper-card flex gap-4 p-3">
              <Link href={`/products/${i.product.slug}`} className="relative h-24 w-24 shrink-0 overflow-hidden rounded-[12px] bg-[color:var(--color-linen)]">
                <ProductImage src={i.product.imageUrl} alt={i.product.name} sizes="96px" />
              </Link>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-[color:var(--color-graphite)]">{i.product.brand}</p>
                <Link href={`/products/${i.product.slug}`} className="line-clamp-2 font-medium leading-snug hover:underline">{i.product.name}</Link>
                <p className="mt-1 text-sm text-[color:var(--color-graphite)]" data-tabular>
                  {i.quantity} × {formatINR(i.product.price)} = <span className="font-semibold text-[color:var(--color-ink)]">{formatINR(p.total)}</span>
                  {p.bulkApplied && <span className="highlight ml-1.5 text-xs font-semibold text-[color:var(--color-ink)]">10% bulk</span>}
                </p>
                <StockBadge stock={i.product.stock} className="mt-2" />
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
