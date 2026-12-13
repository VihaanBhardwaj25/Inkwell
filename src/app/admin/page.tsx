import { and, count, desc, eq, lte, ne, sum } from "drizzle-orm";
import { AlertTriangle, IndianRupee, Package, ShoppingCart, Sparkles } from "lucide-react";
import Link from "next/link";
import { RegenerateSummariesButton, TestAIButton } from "@/components/admin/admin-bits";
import { StatusPill } from "@/components/order-status";
import { db } from "@/db";
import { orders, products, reviewSummaries, users } from "@/db/schema";
import { aiProvidersConfigured } from "@/lib/ai";
import { requireAdmin } from "@/lib/auth";
import { formatINR } from "@/lib/money";

export default async function AdminHome() {
  await requireAdmin("/admin");
  const [[rev], [prod], lowStock, recent, summaries] = await Promise.all([
    db.select({ revenue: sum(orders.total), n: count() }).from(orders).where(ne(orders.status, "cancelled")),
    db.select({ n: count() }).from(products).where(eq(products.isActive, true)),
    db
      .select({ id: products.id, name: products.name, brand: products.brand, stock: products.stock })
      .from(products)
      .where(and(eq(products.isActive, true), lte(products.stock, 10)))
      .orderBy(products.stock)
      .limit(8),
    db
      .select({ id: orders.id, orderNumber: orders.orderNumber, total: orders.total, status: orders.status, createdAt: orders.createdAt, customer: users.name })
      .from(orders)
      .innerJoin(users, eq(users.id, orders.userId))
      .orderBy(desc(orders.createdAt))
      .limit(6),
    db.select({ source: reviewSummaries.source, n: count() }).from(reviewSummaries).groupBy(reviewSummaries.source),
  ]);
  const providers = aiProvidersConfigured();
  const aiCount = summaries.find((s) => s.source === "ai")?.n ?? 0;
  const fbCount = summaries.find((s) => s.source !== "ai")?.n ?? 0;

  const kpis = [
    { label: "Revenue (test)", value: formatINR(Number(rev?.revenue ?? 0)), icon: IndianRupee },
    { label: "Orders", value: String(rev?.n ?? 0), icon: ShoppingCart },
    { label: "Live products", value: String(prod?.n ?? 0), icon: Package },
    { label: "Low or out of stock", value: String(lowStock.length), icon: AlertTriangle },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-[2.4rem] leading-tight">Store overview</h1>
        <Link href="/admin/products/new" className="btn btn-primary btn-sm">
          Add a product
        </Link>
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {kpis.map((k) => (
          <div key={k.label} className="paper-card p-4">
            <k.icon size={18} className="text-[color:var(--color-cobalt)]" />
            <p className="mt-3 text-2xl font-semibold" data-tabular>{k.value}</p>
            <p className="text-sm text-[color:var(--color-graphite)]">{k.label}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <section className="paper-card p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-xl">Recent orders</h2>
            <Link href="/admin/orders" className="text-sm font-semibold text-[color:var(--color-cobalt)] hover:underline">All orders</Link>
          </div>
          <ul className="mt-4 divide-y divide-[color:var(--color-ink)]/8 text-sm">
            {recent.map((o) => (
              <li key={o.id} className="flex items-center gap-3 py-2.5" data-tabular>
                <Link href={`/admin/orders/${o.id}`} className="font-semibold hover:underline">{o.orderNumber}</Link>
                <span className="truncate text-[color:var(--color-graphite)]">{o.customer}</span>
                <span className="ml-auto">{formatINR(o.total)}</span>
                <StatusPill status={o.status} />
              </li>
            ))}
          </ul>
        </section>
        <section className="paper-card p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-xl">Needs restocking</h2>
            <Link href="/admin/products?filter=low" className="text-sm font-semibold text-[color:var(--color-cobalt)] hover:underline">Manage stock</Link>
          </div>
          <ul className="mt-4 divide-y divide-[color:var(--color-ink)]/8 text-sm">
            {lowStock.map((p) => (
              <li key={p.id} className="flex items-center gap-3 py-2.5">
                <Link href={`/admin/products/${p.id}`} className="truncate hover:underline">{p.brand} {p.name}</Link>
                <span className={p.stock === 0 ? "ml-auto font-semibold text-[color:var(--color-danger)]" : "ml-auto font-semibold text-[#8a5a00]"} data-tabular>
                  {p.stock === 0 ? "Out of stock" : `${p.stock} left`}
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="paper-card flex flex-wrap items-center gap-4 p-5">
        <Sparkles className="text-[color:var(--color-cobalt)]" />
        <div className="min-w-0 flex-1">
          <h2 className="text-xl">AI features</h2>
          <p className="text-sm text-[color:var(--color-graphite)]">
            {providers.length ? `Provider chain: ${providers.join(" → ")}.` : "No LLM provider configured — the kit builder and summaries use the offline fallback."}{" "}
            {aiCount} AI summaries, {fbCount} offline summaries.
          </p>
        </div>
        <RegenerateSummariesButton />
        <TestAIButton />
      </section>
    </div>
  );
}
