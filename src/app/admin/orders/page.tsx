import { count, desc, eq } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { OrderStatusSelect } from "@/components/admin/admin-bits";
import { db } from "@/db";
import { orderItems, orders, users } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { formatINR } from "@/lib/money";

export const metadata: Metadata = { title: "Orders" };

export default async function AdminOrders() {
  await requireAdmin("/admin/orders");
  const rows = await db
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
  return (
    <div>
      <h1 className="text-[2.4rem] leading-tight">Orders</h1>
      <p className="text-sm text-[color:var(--color-graphite)]" data-tabular>{rows.length} orders from all customers</p>
      <div className="paper-card mt-6 overflow-x-auto">
        <table className="w-full min-w-[52rem] text-sm" data-tabular data-testid="admin-orders-table">
          <thead>
            <tr className="border-b border-[color:var(--color-ink)]/10 text-left text-xs text-[color:var(--color-graphite)]">
              <th className="p-3 font-medium">Order</th>
              <th className="p-3 font-medium">Customer</th>
              <th className="p-3 font-medium">Items</th>
              <th className="p-3 font-medium">Name label</th>
              <th className="p-3 text-right font-medium">Total</th>
              <th className="p-3 font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((o) => (
              <tr key={o.id} className="border-b border-[color:var(--color-ink)]/6 last:border-0" data-testid="admin-order-row">
                <td className="p-3">
                  <Link href={`/admin/orders/${o.id}`} className="font-semibold text-[color:var(--color-cobalt)] hover:underline">{o.orderNumber}</Link>
                  <span className="block text-xs text-[color:var(--color-graphite)]">{o.createdAt.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</span>
                </td>
                <td className="p-3">
                  {o.customer}
                  <span className="block text-xs text-[color:var(--color-graphite)]">{o.email} · {o.city}</span>
                </td>
                <td className="p-3">
                  {o.lines} line{o.lines === 1 ? "" : "s"}
                  {o.bulkDiscount > 0 && <span className="block text-xs text-[color:var(--color-viridian)]">bulk −{formatINR(o.bulkDiscount)}</span>}
                </td>
                <td className="p-3">
                  {o.labelName ? (
                    <span>
                      <span className="font-[family-name:var(--font-hand)] text-base">{o.labelName}</span>
                      <span className="block text-xs text-[color:var(--color-graphite)]">+{formatINR(o.labelFee)}</span>
                    </span>
                  ) : (
                    <span className="text-[color:var(--color-faint)]">—</span>
                  )}
                </td>
                <td className="p-3 text-right font-semibold">{formatINR(o.total)}</td>
                <td className="p-3">
                  <OrderStatusSelect orderId={o.id} status={o.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
