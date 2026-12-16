import clsx from "clsx";
import { and, count, desc, eq, gte, lte, ne, sql, sum } from "drizzle-orm";
import { AlertTriangle, ArrowUpRight, CheckCircle2, IndianRupee, Package, Plus, ShoppingBag, Sparkles } from "lucide-react";
import Link from "next/link";
import type { ComponentType } from "react";
import { RegenerateSummariesButton, StockAdjuster, TestAIButton } from "@/components/admin/admin-bits";
import { EmptyState, Panel, PanelLink, PageHeader, StatusDot, ThumbTile } from "@/components/admin/admin-ui";
import { RevenueChart, type RevenueDay } from "@/components/admin/revenue-chart";
import { CountUp } from "@/components/motion";
import { StatusPill } from "@/components/order-status";
import { ProductImage } from "@/components/product-image";
import { db } from "@/db";
import { orderItems, orders, products, reviewSummaries, users } from "@/db/schema";
import { aiProvidersConfigured } from "@/lib/ai";
import { requireAdmin } from "@/lib/auth";
import { formatINR } from "@/lib/money";

const DAYS = 30;
const TZ = "Asia/Kolkata";

/** The last `DAYS` calendar days in IST, oldest first. */
function dayWindow() {
  const now = Date.now();
  const keyFmt = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" });
  const shortFmt = new Intl.DateTimeFormat("en-IN", { timeZone: TZ, day: "numeric", month: "short" });
  const longFmt = new Intl.DateTimeFormat("en-IN", { timeZone: TZ, weekday: "short", day: "numeric", month: "short" });
  const days = Array.from({ length: DAYS }, (_, i) => {
    const d = new Date(now - (DAYS - 1 - i) * 86_400_000);
    return { key: keyFmt.format(d), label: shortFmt.format(d), long: longFmt.format(d) };
  });
  return { days, since: new Date(now - (DAYS + 1) * 86_400_000) };
}

function greeting() {
  const h = Number(new Intl.DateTimeFormat("en-IN", { timeZone: TZ, hour: "numeric", hourCycle: "h23" }).format(new Date()));
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

async function getOverview() {
  const { days, since } = dayWindow();
  const dayExpr = sql<string>`to_char(${orders.createdAt} at time zone 'Asia/Kolkata', 'YYYY-MM-DD')`;
  const [[rev], byStatus, [prod], [low], lowStock, recent, summaries, daily] = await Promise.all([
    db
      .select({ revenue: sum(orders.total), n: count() })
      .from(orders)
      .where(ne(orders.status, "cancelled")),
    db.select({ status: orders.status, n: count() }).from(orders).groupBy(orders.status),
    db.select({ live: sql<number>`count(*) filter (where ${products.isActive})`.mapWith(Number), all: count() }).from(products),
    db
      .select({ n: count(), out: sql<number>`count(*) filter (where ${products.stock} <= 0)`.mapWith(Number) })
      .from(products)
      .where(and(eq(products.isActive, true), lte(products.stock, 10))),
    db
      .select({ id: products.id, name: products.name, brand: products.brand, stock: products.stock, imageUrl: products.imageUrl })
      .from(products)
      .where(and(eq(products.isActive, true), lte(products.stock, 10)))
      .orderBy(products.stock, products.name)
      .limit(6),
    db
      .select({
        id: orders.id,
        orderNumber: orders.orderNumber,
        total: orders.total,
        status: orders.status,
        createdAt: orders.createdAt,
        customer: users.name,
        lines: count(orderItems.id),
      })
      .from(orders)
      .innerJoin(users, eq(users.id, orders.userId))
      .leftJoin(orderItems, eq(orderItems.orderId, orders.id))
      .groupBy(orders.id, users.id)
      .orderBy(desc(orders.createdAt))
      .limit(6),
    db.select({ source: reviewSummaries.source, n: count() }).from(reviewSummaries).groupBy(reviewSummaries.source),
    db
      .select({ day: dayExpr, revenue: sum(orders.total).mapWith(Number), n: count() })
      .from(orders)
      .where(and(ne(orders.status, "cancelled"), gte(orders.createdAt, since)))
      .groupBy(dayExpr),
  ]);
  const byDay = new Map(daily.map((d) => [d.day, d]));
  const series: RevenueDay[] = days.map((d) => ({ ...d, revenue: byDay.get(d.key)?.revenue ?? 0, orders: byDay.get(d.key)?.n ?? 0 }));
  return { rev, byStatus, prod, low, lowStock, recent, summaries, series };
}

type Kpi = {
  label: string;
  value: number;
  prefix?: string;
  sub: string;
  subTone?: "warning";
  href: string;
  icon: ComponentType<{ size?: number; strokeWidth?: number; className?: string }>;
  iconClass: string;
};

export default async function AdminHome() {
  const admin = await requireAdmin("/admin");
  const { rev, byStatus, prod, low, lowStock, recent, summaries, series } = await getOverview();
  const providers = aiProvidersConfigured();
  const aiCount = summaries.find((s) => s.source === "ai")?.n ?? 0;
  const fbCount = summaries.filter((s) => s.source !== "ai").reduce((n, s) => n + s.n, 0);
  const toPack = byStatus.find((s) => s.status === "placed")?.n ?? 0;
  const lowCount = low?.n ?? 0;
  const outCount = low?.out ?? 0;
  const live = prod?.live ?? 0;
  const hidden = (prod?.all ?? 0) - live;
  const firstName = admin.name
    .replace(/\s*\(.*?\)\s*/g, " ")
    .trim()
    .split(/\s+/)[0];

  const kpis: Kpi[] = [
    {
      label: "Revenue (test)",
      value: Math.round(Number(rev?.revenue ?? 0) / 100),
      prefix: "₹",
      sub: "All time, excluding cancelled",
      href: "/admin/orders",
      icon: IndianRupee,
      iconClass: "bg-success/10 text-success",
    },
    {
      label: "Orders",
      value: rev?.n ?? 0,
      sub: toPack ? `${toPack} waiting to be packed` : "Nothing waiting to be packed",
      href: toPack ? "/admin/orders?status=placed" : "/admin/orders",
      icon: ShoppingBag,
      iconClass: "bg-accent/10 text-accent-deep",
    },
    {
      label: "Live products",
      value: live,
      sub: hidden ? `${hidden} hidden from the shop` : "Every product is visible",
      href: "/admin/products",
      icon: Package,
      iconClass: "bg-[#2b59ff]/10 text-[#2b59ff]",
    },
    {
      label: "Low or out of stock",
      value: lowCount,
      sub: lowCount ? (outCount ? `${outCount} out of stock` : "Running low") : "All stocked up",
      subTone: lowCount ? "warning" : undefined,
      href: "/admin/products?filter=low",
      icon: AlertTriangle,
      iconClass: lowCount ? "bg-warning/10 text-warning" : "bg-tile text-ink-2",
    },
  ];

  return (
    <div>
      <PageHeader
        title="Overview"
        description={`${greeting()}, ${firstName}. Here’s how the store is doing.`}
        actions={
          <Link href="/admin/products/new" className="btn btn-primary btn-sm">
            <Plus size={16} strokeWidth={2.2} aria-hidden /> Add a product
          </Link>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {kpis.map((k) => (
          <Link
            key={k.label}
            href={k.href}
            className="group relative flex flex-col rounded-[20px] bg-paper p-4 ring-1 ring-black/[0.08] transition duration-300 hover:shadow-card hover:ring-black/[0.1] sm:p-5"
          >
            <div className="flex items-start justify-between gap-2">
              <span className="text-[13px] font-medium leading-snug text-ink-2 sm:text-[14px]">{k.label}</span>
              <span className={clsx("grid h-8 w-8 shrink-0 place-items-center rounded-full", k.iconClass)}>
                <k.icon size={16} strokeWidth={2} aria-hidden />
              </span>
            </div>
            <p className="mt-3 text-[26px] font-semibold leading-none tracking-[-0.03em] sm:mt-4 sm:text-[34px]">
              <CountUp to={k.value} prefix={k.prefix} />
            </p>
            <p
              className={clsx(
                "mt-2.5 flex items-center gap-1.5 text-[12px] leading-snug sm:text-[13px]",
                k.subTone === "warning" ? "text-warning" : "text-ink-3",
              )}
            >
              {k.subTone === "warning" && <StatusDot tone="warning" />}
              {k.sub}
            </p>
            <ArrowUpRight
              size={16}
              aria-hidden
              className="absolute bottom-4 right-4 text-ink-3 opacity-0 transition duration-300 group-hover:opacity-100 sm:bottom-5 sm:right-5"
            />
          </Link>
        ))}
      </div>

      <div className="mt-4 grid grid-cols-[minmax(0,1fr)] items-start gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(320px,372px)]">
        <div className="min-w-0 space-y-4">
          <Panel title="Revenue" description={`Last ${DAYS} days · test payments, excluding cancelled orders`}>
            <RevenueChart days={series} />
          </Panel>
          <Panel title="Recent orders" action={<PanelLink href="/admin/orders">All orders</PanelLink>} bodyClassName="pb-2 pt-3">
            {recent.length ? (
              <table className="w-full text-[14px]" data-tabular>
                <thead>
                  <tr className="text-left text-[12px] text-ink-3">
                    <th className="py-2 pl-5 pr-3 font-medium sm:pl-6">Order</th>
                    <th className="hidden px-3 py-2 font-medium sm:table-cell">Customer</th>
                    <th className="hidden px-3 py-2 font-medium md:table-cell">Date</th>
                    <th className="px-3 py-2 text-right font-medium">Total</th>
                    <th className="py-2 pl-3 pr-5 text-right font-medium sm:pr-6">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {recent.map((o) => (
                    <tr key={o.id} className="group border-t border-hair transition-colors hover:bg-tile/50">
                      <td className="py-3 pl-5 pr-3 sm:pl-6">
                        <Link href={`/admin/orders/${o.id}`} className="font-mono font-semibold text-ink hover:text-link">
                          {o.orderNumber}
                        </Link>
                        <span className="block text-[12px] text-ink-2 sm:hidden">{o.customer}</span>
                        <span className="hidden text-[12px] text-ink-3 sm:block">
                          {o.lines} {o.lines === 1 ? "item" : "items"}
                        </span>
                      </td>
                      <td className="hidden max-w-[12rem] truncate px-3 py-3 text-ink-2 sm:table-cell">{o.customer}</td>
                      <td className="hidden whitespace-nowrap px-3 py-3 text-ink-2 md:table-cell">
                        {o.createdAt.toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: TZ })}
                      </td>
                      <td className="px-3 py-3 text-right font-medium">{formatINR(o.total)}</td>
                      <td className="py-3 pl-3 pr-5 text-right sm:pr-6">
                        <StatusPill status={o.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <EmptyState icon={<ShoppingBag size={22} />} title="No orders yet">
                New orders will appear here as soon as they’re placed.
              </EmptyState>
            )}
          </Panel>
        </div>
        <div className="min-w-0 space-y-4">
          <Panel
            title="Needs restocking"
            description={lowCount ? `${lowCount} live ${lowCount === 1 ? "product is" : "products are"} at 10 or fewer` : "Stock levels look healthy"}
            action={lowCount > lowStock.length ? <PanelLink href="/admin/products?filter=low">All</PanelLink> : undefined}
            bodyClassName="px-2 pb-2 pt-3 sm:px-3 sm:pb-3"
          >
            {lowStock.length ? (
              <ul>
                {lowStock.map((p) => (
                  <li key={p.id} className="flex items-center gap-3 rounded-[14px] px-3 py-2.5 transition hover:bg-tile/60">
                    <ThumbTile size={40}>
                      <ProductImage src={p.imageUrl} alt="" sizes="40px" />
                    </ThumbTile>
                    <div className="min-w-0 flex-1">
                      <Link href={`/admin/products/${p.id}`} className="block truncate text-[14px] font-medium hover:underline">
                        {p.name}
                      </Link>
                      <p className={clsx("flex items-center gap-1.5 text-[12px]", p.stock <= 0 ? "text-danger" : "text-warning")}>
                        <StatusDot tone={p.stock <= 0 ? "danger" : "warning"} />
                        <span className="shrink-0 whitespace-nowrap">{p.stock <= 0 ? "Out of stock" : `${p.stock} left`}</span>
                        <span className="min-w-0 truncate text-ink-3">· {p.brand}</span>
                      </p>
                    </div>
                    <StockAdjuster productId={p.id} stock={p.stock} />
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState icon={<CheckCircle2 size={22} />} title="Everything’s in stock" className="!py-10">
                Products at 10 or fewer units will show up here.
              </EmptyState>
            )}
          </Panel>

          <section className="card relative overflow-hidden p-5 sm:p-6">
            <div aria-hidden className="ai-gradient pointer-events-none absolute -right-16 -top-20 h-44 w-44 rounded-full opacity-[0.14] blur-3xl" />
            <div className="relative flex items-center gap-3">
              <span className="ai-gradient grid h-9 w-9 place-items-center rounded-[11px] text-white shadow-[0_4px_14px_-4px_rgb(94_92_230/0.6)]">
                <Sparkles size={17} strokeWidth={2} aria-hidden />
              </span>
              <div>
                <h2 className="text-[17px] font-semibold leading-tight tracking-[-0.018em]">AI features</h2>
                <p className="text-[13px] text-ink-2">Review summaries and the Kit Builder</p>
              </div>
            </div>

            <div className="relative mt-5">
              <p className="text-[13px] font-medium text-ink-2">Provider chain</p>
              {providers.length ? (
                <ol className="mt-2 space-y-1.5" aria-label={`Provider chain: ${providers.join(" → ")}`}>
                  {[...providers, "Offline fallback"].map((p, i, all) => {
                    const m = /^(.*?)\s*\((.*)\)$/.exec(p);
                    const fallback = i === all.length - 1;
                    return (
                      <li key={p} className="flex items-center gap-2.5 rounded-[12px] bg-tile px-3 py-2">
                        <span
                          className={clsx(
                            "grid h-5 w-5 shrink-0 place-items-center rounded-full text-[11px] font-semibold",
                            fallback ? "bg-black/[0.07] text-ink-2" : "bg-ink text-white",
                          )}
                          data-tabular
                        >
                          {i + 1}
                        </span>
                        <span className="min-w-0 leading-tight">
                          <span className={clsx("block truncate text-[13px] font-medium", fallback && "text-ink-2")}>{m ? m[1] : p}</span>
                          {m && <span className="block truncate text-[12px] text-ink-3">{m[2]}</span>}
                        </span>
                      </li>
                    );
                  })}
                </ol>
              ) : (
                <p className="mt-2 rounded-[12px] bg-tile px-3 py-2.5 text-[13px] text-ink-2">
                  No LLM provider configured. The Kit Builder and summaries use the offline fallback.
                </p>
              )}
            </div>

            <dl className="relative mt-4 grid grid-cols-2 gap-2" data-tabular>
              <div className="rounded-[12px] px-3 py-2 ring-1 ring-inset ring-hair">
                <dt className="text-[12px] text-ink-2">AI summaries</dt>
                <dd className="text-[20px] font-semibold tracking-[-0.02em]">{aiCount}</dd>
              </div>
              <div className="rounded-[12px] px-3 py-2 ring-1 ring-inset ring-hair">
                <dt className="text-[12px] text-ink-2">Offline summaries</dt>
                <dd className="text-[20px] font-semibold tracking-[-0.02em]">{fbCount}</dd>
              </div>
            </dl>

            <div className="relative mt-4 flex flex-col gap-2">
              <RegenerateSummariesButton className="w-full" />
              <TestAIButton />
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
