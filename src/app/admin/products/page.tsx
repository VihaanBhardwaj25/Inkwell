import { asc } from "drizzle-orm";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { StockAdjuster } from "@/components/admin/admin-bits";
import { AdminProductSearch } from "@/components/admin/product-search";
import { db } from "@/db";
import { products } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { categoryLabel } from "@/lib/catalog";
import { formatINR } from "@/lib/money";

export const metadata: Metadata = { title: "Products" };

export default async function AdminProducts({ searchParams }: { searchParams: Promise<{ q?: string; filter?: string }> }) {
  await requireAdmin("/admin/products");
  const { q = "", filter } = await searchParams;
  let rows = await db.select().from(products).orderBy(asc(products.category), asc(products.brand), asc(products.name));
  const term = q.trim().toLowerCase();
  if (term) rows = rows.filter((p) => `${p.name} ${p.brand} ${p.category}`.toLowerCase().includes(term));
  if (filter === "low") rows = rows.filter((p) => p.stock <= 10);

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[2.4rem] leading-tight">Products</h1>
          <p className="text-sm text-[color:var(--color-graphite)]" data-tabular>{rows.length} shown</p>
        </div>
        <Link href="/admin/products/new" className="btn btn-primary btn-sm" data-testid="admin-new-product">
          Add a product
        </Link>
      </div>
      <AdminProductSearch initial={q} lowOnly={filter === "low"} />
      <div className="paper-card mt-4 overflow-x-auto">
        <table className="w-full min-w-[46rem] text-sm" data-tabular data-testid="admin-products-table">
          <thead>
            <tr className="border-b border-[color:var(--color-ink)]/10 text-left text-xs text-[color:var(--color-graphite)]">
              <th className="p-3 font-medium">Product</th>
              <th className="p-3 font-medium">Category</th>
              <th className="p-3 text-right font-medium">Price</th>
              <th className="p-3 text-center font-medium">Stock</th>
              <th className="p-3 font-medium">Status</th>
              <th className="p-3" />
            </tr>
          </thead>
          <tbody>
            {rows.map((p) => (
              <tr key={p.id} className="border-b border-[color:var(--color-ink)]/6 last:border-0">
                <td className="p-3">
                  <div className="flex items-center gap-3">
                    <span className="relative h-10 w-10 shrink-0 overflow-hidden rounded-[8px] bg-[color:var(--color-linen)]">
                      <Image src={p.imageUrl.startsWith("/") ? p.imageUrl : "/products/placeholder.webp"} alt="" fill sizes="40px" className="object-cover" />
                    </span>
                    <span className="min-w-0">
                      <span className="block max-w-[18rem] truncate font-medium">{p.name}</span>
                      <span className="text-xs text-[color:var(--color-graphite)]">{p.brand}</span>
                    </span>
                  </div>
                </td>
                <td className="p-3">{categoryLabel(p.category)}</td>
                <td className="p-3 text-right">{formatINR(p.price)}</td>
                <td className="p-3 text-center">
                  <StockAdjuster productId={p.id} stock={p.stock} />
                </td>
                <td className="p-3">
                  {p.isActive ? <span className="text-[color:var(--color-viridian)]">Live</span> : <span className="text-[color:var(--color-graphite)]">Hidden</span>}
                </td>
                <td className="p-3 text-right">
                  <Link href={`/admin/products/${p.id}`} className="font-semibold text-[color:var(--color-cobalt)] hover:underline">
                    Edit
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
