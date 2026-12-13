import { and, count, eq, ne, sum } from "drizzle-orm";
import { Mail, Phone } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { OrderStatusSelect } from "@/components/admin/admin-bits";
import { PageHeader, Panel } from "@/components/admin/admin-ui";
import { Receipt } from "@/components/receipt";
import { db } from "@/db";
import { orders, users } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { formatINR } from "@/lib/money";
import { getOrderForViewer } from "@/lib/orders";

export const metadata: Metadata = { title: "Order" };

const TZ = "Asia/Kolkata";

function initials(name: string) {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
}

export default async function AdminOrder({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const admin = await requireAdmin(`/admin/orders/${id}`);
  const order = await getOrderForViewer(id, admin, true);
  if (!order) notFound();
  const [[customer], [history]] = await Promise.all([
    db.select({ name: users.name, email: users.email }).from(users).where(eq(users.id, order.userId)),
    db
      .select({ n: count(), spent: sum(orders.total).mapWith(Number) })
      .from(orders)
      .where(and(eq(orders.userId, order.userId), ne(orders.status, "cancelled"))),
  ]);
  // Dates only: the receipt below prints the exact time.
  const placed = order.createdAt.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: TZ });
  const updated = order.updatedAt.toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: TZ });
  const pieces = order.items.reduce((n, i) => n + i.quantity, 0);

  return (
    <div>
      <PageHeader
        title={order.orderNumber}
        back={{ href: "/admin/orders", label: "Orders" }}
        description={
          <span data-tabular>
            Placed {placed} · {customer?.name ?? order.fullName}
          </span>
        }
      />

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-4 xl:grid-cols-[minmax(0,1fr)_340px] xl:grid-rows-[auto_1fr] xl:gap-6">
        <Panel title="Status" description="Customers see this on their order page." className="xl:col-start-2 xl:row-start-1">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <OrderStatusSelect orderId={order.id} status={order.status} size="md" />
            <span className="text-[13px] text-ink-3" data-tabular>
              Last updated {updated}
            </span>
          </div>
          <dl className="mt-5 grid grid-cols-3 gap-2 text-center" data-tabular>
            <div className="rounded-[12px] bg-tile px-2 py-2.5">
              <dt className="text-[12px] text-ink-2">Total</dt>
              <dd className="mt-0.5 text-[15px] font-semibold">{formatINR(order.total)}</dd>
            </div>
            <div className="rounded-[12px] bg-tile px-2 py-2.5">
              <dt className="text-[12px] text-ink-2">Lines</dt>
              <dd className="mt-0.5 text-[15px] font-semibold">{order.items.length}</dd>
            </div>
            <div className="rounded-[12px] bg-tile px-2 py-2.5">
              <dt className="text-[12px] text-ink-2">Pieces</dt>
              <dd className="mt-0.5 text-[15px] font-semibold">{pieces}</dd>
            </div>
          </dl>
        </Panel>

        <div className="min-w-0 xl:col-start-1 xl:row-span-2 xl:row-start-1">
          <Receipt order={order} linkProducts={false} />
        </div>

        <Panel title="Customer" className="xl:col-start-2 xl:row-start-2">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-tile text-[13px] font-semibold text-ink-2">
              {initials(customer?.name ?? order.fullName)}
            </span>
            <div className="min-w-0">
              <p className="truncate text-[15px] font-medium">{customer?.name ?? order.fullName}</p>
              <p className="text-[13px] text-ink-2" data-tabular>
                {history?.n ?? 0} {history?.n === 1 ? "order" : "orders"} · {formatINR(history?.spent ?? 0)} total
              </p>
            </div>
          </div>
          <ul className="mt-4 space-y-1 text-[14px]">
            {customer?.email && (
              <li>
                <a href={`mailto:${customer.email}`} className="-mx-2 flex items-center gap-2.5 rounded-[10px] px-2 py-1.5 text-link transition hover:bg-tile">
                  <Mail size={15} className="shrink-0 text-ink-3" aria-hidden />
                  <span className="truncate">{customer.email}</span>
                </a>
              </li>
            )}
            <li>
              <a
                href={`tel:+91${order.phone}`}
                className="-mx-2 flex items-center gap-2.5 rounded-[10px] px-2 py-1.5 text-link transition hover:bg-tile"
                data-tabular
              >
                <Phone size={15} className="shrink-0 text-ink-3" aria-hidden />
                +91 {order.phone}
              </a>
            </li>
          </ul>
          <p className="mt-3 border-t border-hair pt-3 text-[13px] text-ink-2">
            Ships to {order.city}, {order.state} {order.pincode}
          </p>
        </Panel>
      </div>
    </div>
  );
}
