"use client";

import clsx from "clsx";
import { Check, Columns2, Eye, Minus } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { formatINR } from "@/lib/money";
import { priceCart, priceLine } from "@/lib/pricing";
import { AddClassListButton } from "./class-list-actions";
import { ProductImage } from "./product-image";
import { Sheet } from "./ui";

export type ClientClassList = {
  id: number;
  slug: string;
  name: string;
  gradeLabel: string;
  description: string;
  imageUrl: string;
  items: { quantity: number; product: { id: number; slug: string; name: string; brand: string; price: number; stock: number; imageUrl: string } }[];
};

function totalsOf(l: ClientClassList) {
  return priceCart(l.items.map((i) => ({ unitPrice: i.product.price, quantity: i.quantity })));
}

export function ClassListBrowser({ lists }: { lists: ClientClassList[] }) {
  const [preview, setPreview] = useState<ClientClassList | null>(null);
  const [compare, setCompare] = useState<number[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);

  const toggleCompare = (id: number) =>
    setCompare((c) => (c.includes(id) ? c.filter((x) => x !== id) : c.length >= 3 ? [...c.slice(1), id] : [...c, id]));

  return (
    <>
      <div className="grid gap-5 md:grid-cols-2" data-testid="class-list-grid">
        {lists.map((l) => {
          const t = totalsOf(l);
          const outCount = l.items.filter((i) => i.product.stock < i.quantity).length;
          const chosen = compare.includes(l.id);
          return (
            <article key={l.id} className={clsx("paper-card grid overflow-hidden transition sm:grid-cols-[0.9fr_1.1fr]", chosen && "ring-2 ring-[color:var(--color-cobalt)]")} data-testid="class-list-card">
              <Link href={`/class-lists/${l.slug}`} className="relative block aspect-[4/3] bg-[color:var(--color-linen-deep)] sm:aspect-auto">
                <Image src={l.imageUrl} alt={`Items in the ${l.name}`} fill sizes="(min-width: 768px) 25vw, 100vw" className="object-cover" />
              </Link>
              <div className="flex flex-col p-5">
                <p className="font-[family-name:var(--font-hand)] text-lg text-[color:var(--color-cobalt)]">{l.gradeLabel}</p>
                <Link href={`/class-lists/${l.slug}`} className="font-display text-[1.6rem] leading-tight hover:underline">
                  {l.name}
                </Link>
                <p className="mt-2 line-clamp-3 text-sm text-[color:var(--color-graphite)]">{l.description}</p>
                <div className="mt-4 flex items-baseline gap-2" data-tabular>
                  <span className="text-xl font-semibold">{formatINR(t.merchandiseTotal)}</span>
                  <span className="text-sm text-[color:var(--color-graphite)]">
                    {l.items.length} products · {t.itemCount} pieces
                  </span>
                </div>
                {t.bulkDiscount > 0 && <p className="text-xs font-semibold text-[color:var(--color-viridian)]">Includes {formatINR(t.bulkDiscount)} bulk savings</p>}
                {outCount > 0 && <p className="mt-1 text-xs font-semibold text-[#8a5a00]">{outCount} item{outCount > 1 ? "s" : ""} short on stock — the rest will still be added</p>}
                <div className="mt-auto flex flex-wrap gap-2 pt-5">
                  <AddClassListButton classListId={l.id} className="flex-1" />
                  <button type="button" className="btn btn-ghost" onClick={() => setPreview(l)} data-testid="preview-class-list">
                    <Eye size={16} /> Preview
                  </button>
                </div>
                <label className="mt-3 flex cursor-pointer items-center gap-2 text-sm text-[color:var(--color-graphite)]">
                  <input type="checkbox" className="h-4 w-4 accent-[color:var(--color-cobalt)]" checked={chosen} onChange={() => toggleCompare(l.id)} data-testid="compare-toggle" />
                  Compare
                </label>
              </div>
            </article>
          );
        })}
      </div>

      {compare.length > 0 && (
        <div className="fixed inset-x-0 bottom-4 z-40 flex justify-center px-4">
          <div className="glass flex items-center gap-3 rounded-full py-2 pl-5 pr-2 shadow-[var(--shadow-lift)]">
            <span className="text-sm font-medium" data-tabular>
              {compare.length} list{compare.length > 1 ? "s" : ""} selected
            </span>
            <button type="button" className="btn btn-sm !rounded-full text-[color:var(--color-graphite)] hover:bg-black/5" onClick={() => setCompare([])}>
              Clear
            </button>
            <button type="button" className="btn btn-ink btn-sm !rounded-full" disabled={compare.length < 2} onClick={() => setCompareOpen(true)} data-testid="open-compare">
              <Columns2 size={15} /> Compare{compare.length < 2 ? " (pick 2+)" : ""}
            </button>
          </div>
        </div>
      )}

      <Sheet open={Boolean(preview)} onClose={() => setPreview(null)} title={preview ? preview.name : ""} testId="class-list-preview" footer={preview ? <PreviewFooter list={preview} /> : undefined}>
        {preview && <PreviewBody list={preview} />}
      </Sheet>

      <Sheet open={compareOpen} onClose={() => setCompareOpen(false)} title="Compare class lists" width="max-w-4xl" testId="class-list-compare">
        <CompareTable lists={lists.filter((l) => compare.includes(l.id))} />
      </Sheet>
    </>
  );
}

export function PreviewBody({ list }: { list: ClientClassList }) {
  return (
    <div className="p-5">
      <p className="text-sm text-[color:var(--color-graphite)]">{list.description}</p>
      <ul className="mt-5 space-y-2.5">
        {list.items.map((i) => {
          const p = priceLine(i.product.price, i.quantity);
          const short = i.product.stock < i.quantity;
          return (
            <li key={i.product.id} className="flex gap-3 rounded-[14px] bg-[color:var(--color-paper)] p-2.5 shadow-[inset_0_0_0_1px_rgb(24_34_63/0.06)]">
              <Link href={`/products/${i.product.slug}`} className="relative h-14 w-14 shrink-0 overflow-hidden rounded-[10px] bg-[color:var(--color-linen)]">
                <ProductImage src={i.product.imageUrl} alt={i.product.name} sizes="56px" />
              </Link>
              <div className="min-w-0 flex-1 text-sm">
                <Link href={`/products/${i.product.slug}`} className="line-clamp-2 font-medium leading-snug hover:underline">
                  {i.product.name}
                </Link>
                <p className="text-[color:var(--color-graphite)]" data-tabular>
                  {i.product.brand} · {i.quantity} × {formatINR(i.product.price)}
                </p>
                {short && <p className="text-xs font-semibold text-[color:var(--color-danger)]">{i.product.stock === 0 ? "Out of stock" : `Only ${i.product.stock} left`}</p>}
              </div>
              <span className="text-sm font-semibold" data-tabular>
                {formatINR(p.total)}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function PreviewFooter({ list }: { list: ClientClassList }) {
  const t = totalsOf(list);
  return (
    <div className="space-y-3">
      <div className="flex items-baseline justify-between" data-tabular>
        <span className="text-sm text-[color:var(--color-graphite)]">{t.itemCount} pieces</span>
        <span className="text-xl font-semibold">{formatINR(t.merchandiseTotal)}</span>
      </div>
      <AddClassListButton classListId={list.id} className="w-full" />
    </div>
  );
}

function CompareTable({ lists }: { lists: ClientClassList[] }) {
  const allProducts = useMemo(() => {
    const m = new Map<number, ClientClassList["items"][number]["product"]>();
    for (const l of lists) for (const i of l.items) m.set(i.product.id, i.product);
    return Array.from(m.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [lists]);
  return (
    <div className="overflow-x-auto p-5">
      <table className="w-full min-w-[36rem] text-sm" data-tabular>
        <thead>
          <tr>
            <th className="w-[40%] pb-3 text-left font-medium text-[color:var(--color-graphite)]">Item</th>
            {lists.map((l) => (
              <th key={l.id} className="pb-3 text-left align-bottom">
                <span className="block font-[family-name:var(--font-hand)] text-base font-normal text-[color:var(--color-cobalt)]">{l.gradeLabel}</span>
                <span className="font-display text-lg font-normal leading-tight">{l.name}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          <tr className="border-y border-[color:var(--color-ink)]/10 bg-[color:var(--color-linen)]/50">
            <td className="py-2.5 font-semibold">Total</td>
            {lists.map((l) => (
              <td key={l.id} className="py-2.5 text-base font-semibold">
                {formatINR(totalsOf(l).merchandiseTotal)}
              </td>
            ))}
          </tr>
          <tr className="border-b border-[color:var(--color-ink)]/10">
            <td className="py-2.5 text-[color:var(--color-graphite)]">Pieces</td>
            {lists.map((l) => (
              <td key={l.id} className="py-2.5">{totalsOf(l).itemCount}</td>
            ))}
          </tr>
          {allProducts.map((p) => (
            <tr key={p.id} className="border-b border-dashed border-[color:var(--color-ink)]/10">
              <td className="py-2 pr-3">
                <span className="font-medium">{p.name}</span>
                <span className="block text-xs text-[color:var(--color-graphite)]">{p.brand} · {formatINR(p.price)}</span>
              </td>
              {lists.map((l) => {
                const it = l.items.find((i) => i.product.id === p.id);
                return (
                  <td key={l.id} className="py-2">
                    {it ? (
                      <span className="inline-flex items-center gap-1.5 font-semibold text-[color:var(--color-viridian)]">
                        <Check size={15} /> × {it.quantity}
                      </span>
                    ) : (
                      <Minus size={15} className="text-[color:var(--color-faint)]" aria-label="Not included" />
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
          <tr>
            <td />
            {lists.map((l) => (
              <td key={l.id} className="pt-4">
                <AddClassListButton classListId={l.id} label="Add this list" className="btn-sm" />
              </td>
            ))}
          </tr>
        </tbody>
      </table>
    </div>
  );
}
