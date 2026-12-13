import clsx from "clsx";
import { asc } from "drizzle-orm";
import { PackageSearch, Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { StockAdjuster } from "@/components/admin/admin-bits";
import { EmptyState, PageHeader, StatusDot, ThumbTile } from "@/components/admin/admin-ui";
import { AdminProductSearch } from "@/components/admin/product-search";
import { ProductImage } from "@/components/product-image";
import { db } from "@/db";
import { products } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { categoryLabel } from "@/lib/catalog";
import { formatINR } from "@/lib/money";

export const metadata: Metadata = { title: "Products" };

const TH = "sticky top-[52px] z-10 border-b border-hair bg-white/80 py-3 text-[12px] font-medium text-ink-3 backdrop-blur-xl backdrop-saturate-150";

export default async function AdminProducts({ searchParams }: { searchParams: Promise<{ q?: string; filter?: string }> }) {
  await requireAdmin("/admin/products");
  const { q = "", filter } = await searchParams;
  const all = await db.select().from(products).orderBy(asc(products.category), asc(products.brand), asc(products.name));
  const lowCount = all.filter((p) => p.stock <= 10).length;
  const liveCount = all.filter((p) => p.isActive).length;
  let rows = all;
  const term = q.trim().toLowerCase();
  if (term) rows = rows.filter((p) => `${p.name} ${p.brand} ${p.category}`.toLowerCase().includes(term));
  if (filter === "low") rows = rows.filter((p) => p.stock <= 10);

  return (
    <div>
      <PageHeader
        title="Products"
        description={
          <span data-tabular>
            {all.length} products · {liveCount} live
            {lowCount > 0 && <span className="text-warning"> · {lowCount} low on stock</span>}
          </span>
        }
        actions={
          <Link href="/admin/products/new" className="btn btn-primary btn-sm" data-testid="admin-new-product">
            <Plus size={16} strokeWidth={2.2} aria-hidden /> Add a product
          </Link>
        }
      />

      <AdminProductSearch initial={q} lowOnly={filter === "low"} counts={{ all: all.length, low: lowCount }} />

      <div className="mt-4 rounded-[20px] bg-white ring-1 ring-black/[0.08]">
        <table className="block w-full text-[14px] md:table" data-tabular data-testid="admin-products-table">
          <thead className="hidden md:table-header-group">
            <tr className="text-left">
              <th className={clsx(TH, "rounded-tl-[20px] pl-5 pr-3 lg:pl-6")}>Product</th>
              <th className={clsx(TH, "px-3")}>Category</th>
              <th className={clsx(TH, "px-3 text-right")}>Price</th>
              <th className={clsx(TH, "px-3 text-center")}>Stock</th>
              <th className={clsx(TH, "px-3")}>Status</th>
              <th className={clsx(TH, "rounded-tr-[20px] pl-3 pr-5 lg:pr-6")}>
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody className="block divide-y divide-hair md:table-row-group [&>tr:last-child>td:first-child]:rounded-bl-[20px] [&>tr:last-child>td:last-child]:rounded-br-[20px]">
            {rows.map((p) => (
              <tr
                key={p.id}
                className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-x-3 gap-y-3 px-4 py-4 transition-colors md:table-row md:p-0 md:hover:bg-tile/50"
              >
                <td className="col-span-2 col-start-1 row-start-1 md:py-3 md:pl-5 md:pr-3 lg:pl-6">
                  <div className="flex items-center gap-3">
                    <ThumbTile size={48} className={clsx(!p.isActive && "opacity-60")}>
                      <ProductImage src={p.imageUrl} alt="" sizes="48px" />
                    </ThumbTile>
                    <div className="min-w-0">
                      <Link
                        href={`/admin/products/${p.id}`}
                        className="line-clamp-2 font-medium leading-snug text-ink hover:text-link md:line-clamp-1 md:max-w-[22rem]"
                      >
                        {p.name}
                      </Link>
                      <p className="mt-0.5 truncate text-[13px] text-ink-2">
                        {p.brand}
                        <span className="md:hidden"> · {categoryLabel(p.category)}</span>
                      </p>
                    </div>
                  </div>
                </td>
                <td className="hidden px-3 py-3 md:table-cell">
                  <span className="inline-flex rounded-full bg-tile px-2.5 py-1 text-[12px] font-medium text-ink-2">{categoryLabel(p.category)}</span>
                </td>
                <td className="col-start-1 row-start-2 font-medium md:px-3 md:py-3 md:text-right">{formatINR(p.price)}</td>
                <td className="col-start-2 row-start-2 md:px-3 md:py-3 md:text-center">
                  <StockAdjuster productId={p.id} stock={p.stock} />
                </td>
                <td className="col-start-3 row-start-2 justify-self-end md:px-3 md:py-3">
                  <span className={clsx("inline-flex items-center gap-1.5 whitespace-nowrap text-[13px]", p.isActive ? "text-ink" : "text-ink-2")}>
                    <StatusDot tone={p.isActive ? "success" : "neutral"} />
                    {p.isActive ? "Live" : "Hidden"}
                  </span>
                </td>
                <td className="col-start-3 row-start-1 self-start justify-self-end md:py-3 md:pl-3 md:pr-5 md:text-right lg:pr-6">
                  <Link
                    href={`/admin/products/${p.id}`}
                    className="inline-flex h-8 items-center rounded-full px-3.5 text-[13px] font-medium text-link ring-1 ring-inset ring-black/[0.1] transition hover:bg-accent hover:text-white hover:ring-accent"
                  >
                    Edit
                  </Link>
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr className="block md:table-row">
                <td colSpan={6} className="block md:table-cell">
                  <EmptyState icon={<PackageSearch size={22} />} title={term ? `No products match “${q.trim()}”` : "No products need restocking"}>
                    {term ? "Try a brand, a category like art, or part of a name." : "Everything has more than 10 units in stock."}
                  </EmptyState>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {rows.length > 0 && (term || filter === "low") && (
        <p className="mt-3 px-1 text-[13px] text-ink-3" data-tabular>
          Showing {rows.length} of {all.length} products
        </p>
      )}
    </div>
  );
}
