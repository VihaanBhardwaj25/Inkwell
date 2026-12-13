import clsx from "clsx";
import { count, desc, eq } from "drizzle-orm";
import { ChevronRight, ShoppingBag, Tag } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { OrderStatusSelect } from "@/components/admin/admin-bits";
import { EmptyState, ORDER_TONE, PageHeader, StatusDot } from "@/components/admin/admin-ui";
import { db } from "@/db";
import { orderItems, orders, users, type OrderStatus } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { ORDER_STATUSES } from "@/lib/catalog";
import { formatINR } from "@/lib/money";

export const metadata: Metadata = { title: "Orders" };

const TH = "sticky top-[52px] z-10 border-b border-hair bg-white/80 py-3 text-[12px] font-medium text-ink-3 backdrop-blur-xl backdrop-saturate-150";

export default async function AdminOrders({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requireAdmin("/admin/orders");
  const { status } = await searchParams;
  const filter = ORDER_STATUSES.find((s) => s.value === status)?.value;
  const all = await db
    .select({
      id: orders.id,
      orderNumber: orders.orderNumber,
      createdAt: orders.createdAt,
      total: orders.total,
      bulkDiscount: orders.bulkDiscount,
      labelName: orders.labelName,
      labelFee: orders.labelFee,
      status: orders.status,
      customer: users.name,
      email: users.email,
      city: orders.city,
      lines: count(orderItems.id),
    })
    .from(orders)
    .innerJoin(users, eq(users.id, orders.userId))
    .leftJoin(orderItems, eq(orderItems.orderId, orders.id))
    .groupBy(orders.id, users.id)
    .orderBy(desc(orders.createdAt));
  const rows = filter ? all.filter((o) => o.status === filter) : all;
  const countOf = (s: OrderStatus) => all.filter((o) => o.status === s).length;
  const revenue = all.filter((o) => o.status !== "cancelled").reduce((n, o) => n + o.total, 0);
  const chips: { value?: OrderStatus; label: string; n: number }[] = [
    { label: "All", n: all.length },
    ...ORDER_STATUSES.map((s) => ({ value: s.value, label: s.label, n: countOf(s.value) })),
  ];

  return (
    <div>
      <PageHeader
        title="Orders"
        description={
          <span data-tabular>
            {all.length} {all.length === 1 ? "order" : "orders"} from all customers · {formatINR(revenue)} in test payments
          </span>
        }
      />

      <nav aria-label="Filter by status" className="no-scrollbar -mx-5 mb-4 flex gap-1.5 overflow-x-auto px-5 sm:mx-0 sm:flex-wrap sm:px-0">
        {chips.map((c) => {
          const on = c.value === filter;
          return (
            <Link
              key={c.label}
              href={c.value ? `/admin/orders?status=${c.value}` : "/admin/orders"}
              scroll={false}
              aria-current={on ? "page" : undefined}
              className={clsx(
                "flex h-9 shrink-0 items-center gap-2 rounded-full px-3.5 text-[14px] font-medium transition-colors",
                on ? "bg-ink text-white" : "bg-tile text-ink hover:bg-tile-2",
              )}
            >
              {c.value && <StatusDot tone={ORDER_TONE[c.value]} />}
              {c.label}
              <span className={clsx("text-[12px] font-semibold", on ? "text-white/70" : "text-ink-3")} data-tabular>
                {c.n}
              </span>
            </Link>
          );
        })}
      </nav>

      <div className="rounded-[20px] bg-white ring-1 ring-black/[0.08]">
        <table className="block w-full text-[14px] md:table" data-tabular data-testid="admin-orders-table">
          <thead className="hidden md:table-header-group">
            <tr className="text-left">
              <th className={clsx(TH, "rounded-tl-[20px] pl-5 pr-3 lg:pl-6")}>Order</th>
              <th className={clsx(TH, "px-3")}>Customer</th>
              <th className={clsx(TH, "hidden px-3 xl:table-cell")}>Items</th>
              <th className={clsx(TH, "px-3")}>Name label</th>
              <th className={clsx(TH, "px-3 text-right")}>Total</th>
              <th className={clsx(TH, "px-3")}>Status</th>
              <th className={clsx(TH, "rounded-tr-[20px] pl-1 pr-4")}>
                <span className="sr-only">Open</span>
              </th>
            </tr>
          </thead>
          <tbody className="block divide-y divide-hair md:table-row-group [&>tr:last-child>td:first-child]:rounded-bl-[20px] [&>tr:last-child>td:last-child]:rounded-br-[20px]">
            {rows.map((o) => (
              <tr
                key={o.id}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2.5 px-4 py-4 transition-colors md:table-row md:p-0 md:hover:bg-tile/50"
                data-testid="admin-order-row"
              >
                <td className="col-start-1 row-start-1 md:py-3.5 md:pl-5 md:pr-3 lg:pl-6">
                  <Link href={`/admin/orders/${o.id}`} className="font-semibold text-ink hover:text-link">
                    {o.orderNumber}
                  </Link>
                  <span className="block text-[12px] text-ink-3">
                    {o.createdAt.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" })}
                  </span>
                </td>
                <td className="col-span-2 col-start-1 row-start-2 min-w-0 md:max-w-[16rem] md:px-3 md:py-3.5">
                  <span className="block truncate font-medium md:font-normal">{o.customer}</span>
                  <span className="block truncate text-[12px] text-ink-2">
                    {o.email} · {o.city}
                  </span>
                </td>
                <td className="hidden px-3 py-3.5 text-ink-2 xl:table-cell">
                  {o.lines} {o.lines === 1 ? "line" : "lines"}
                  {o.bulkDiscount > 0 && <span className="block text-[12px] font-medium text-success">Bulk −{formatINR(o.bulkDiscount)}</span>}
                </td>
                <td className={clsx("col-start-1 row-start-3 md:px-3 md:py-3.5", !o.labelName && "max-md:hidden")}>
                  {o.labelName ? (
                    <span className="inline-flex items-center gap-2">
                      <span className="inline-flex max-w-[11rem] items-center gap-1.5 truncate rounded-[8px] bg-tile px-2 py-1 text-[13px] font-medium">
                        <Tag size={12} className="shrink-0 text-ink-3" aria-hidden />
                        <span className="truncate">{o.labelName}</span>
                      </span>
                      <span className="whitespace-nowrap text-[12px] text-ink-3">+{formatINR(o.labelFee)}</span>
                    </span>
                  ) : (
                    <span className="text-ink-3">—</span>
                  )}
                </td>
                <td className="col-start-2 row-start-1 self-start text-right text-[15px] font-semibold md:px-3 md:py-3.5 md:text-[14px]">
                  {formatINR(o.total)}
                  <span className="block text-[12px] font-normal text-ink-3 xl:hidden">
                    {o.lines} {o.lines === 1 ? "line" : "lines"}
                  </span>
                </td>
                <td className="col-start-2 row-start-3 justify-self-end md:px-3 md:py-3.5">
                  <OrderStatusSelect orderId={o.id} status={o.status} />
                </td>
                <td className="hidden py-3.5 pl-1 pr-4 md:table-cell">
                  <Link
                    href={`/admin/orders/${o.id}`}
                    aria-label={`Open ${o.orderNumber}`}
                    className="grid h-8 w-8 place-items-center rounded-full text-ink-3 transition hover:bg-tile-2 hover:text-ink"
                  >
                    <ChevronRight size={17} aria-hidden />
                  </Link>
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr className="block md:table-row">
                <td colSpan={7} className="block md:table-cell">
                  <EmptyState icon={<ShoppingBag size={22} />} title={filter ? `No ${filter} orders` : "No orders yet"}>
                    {filter ? (
                      <Link href="/admin/orders" className="link">
                        Show all orders
                      </Link>
                    ) : (
                      "Orders appear here the moment a customer checks out."
                    )}
                  </EmptyState>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
