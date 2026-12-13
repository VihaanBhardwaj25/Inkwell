import { Package } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { BuyAgainButton } from "@/components/order-bits";
import { StatusPill } from "@/components/order-status";
import { requireUser } from "@/lib/auth";
import { formatINR } from "@/lib/money";
import { listOrdersForUser } from "@/lib/orders";

export const metadata: Metadata = { title: "My orders" };

export default async function OrdersPage() {
  const user = await requireUser("/orders");
  const orders = await listOrdersForUser(user.id);
  return (
    <div className="mx-auto max-w-[60rem] px-5 pt-10">
      <h1 className="text-[2.6rem] leading-tight">My orders</h1>
      <p className="mt-1 text-[color:var(--color-graphite)]">Every order you&apos;ve placed, with a one-click Buy Again.</p>
      {orders.length === 0 ? (
        <div className="paper-card mt-8 p-10 text-center">
          <Package className="mx-auto text-[color:var(--color-graphite)]" />
          <p className="mt-3 font-display text-2xl">No orders yet</p>
          <p className="mt-1 text-[color:var(--color-graphite)]">When you check out, your receipts will appear here.</p>
          <Link href="/shop" className="btn btn-ink mt-6">
            Start shopping
          </Link>
        </div>
      ) : (
        <ul className="mt-8 space-y-4" data-testid="order-list">
          {orders.map((o) => (
            <li key={o.id} className="paper-card overflow-hidden" data-testid="order-card">
              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-dashed border-[color:var(--color-ink)]/15 bg-[color:var(--color-linen)]/50 px-5 py-3.5 text-sm" data-tabular>
                <span>
                  <span className="block text-xs text-[color:var(--color-graphite)]">Order</span>
                  <span className="font-semibold">{o.orderNumber}</span>
                </span>
                <span>
                  <span className="block text-xs text-[color:var(--color-graphite)]">Placed</span>
                  {o.createdAt.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                </span>
                <span>
                  <span className="block text-xs text-[color:var(--color-graphite)]">Total</span>
                  <span className="font-semibold">{formatINR(o.total)}</span>
                </span>
                <span className="ml-auto">
                  <StatusPill status={o.status} />
                </span>
              </div>
              <div className="grid gap-5 p-5 sm:grid-cols-[1fr_auto]">
                <ul className="space-y-2.5">
                  {o.items.map((i, idx) => (
                    <li key={idx} className="flex items-center gap-3 text-sm">
                      <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-[10px] bg-[color:var(--color-linen)]">
                        <Image src={i.imageUrl} alt="" fill sizes="48px" className="object-cover" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium">{i.name}</span>
                        <span className="text-[color:var(--color-graphite)]" data-tabular>
                          {i.brand} · {i.quantity} × {formatINR(i.unitPrice)}
                          {i.discount > 0 && <span className="highlight ml-2 text-xs font-semibold text-[color:var(--color-ink)]">10% bulk −{formatINR(i.discount)}</span>}
                          {i.stock === 0 && <span className="ml-2 text-xs font-semibold text-[color:var(--color-danger)]">Now out of stock</span>}
                        </span>
                      </span>
                      <span className="font-semibold" data-tabular>{formatINR(i.lineTotal)}</span>
                    </li>
                  ))}
                </ul>
                <div className="flex flex-col gap-2 sm:w-44">
                  {o.labelName && (
                    <p className="rounded-[10px] bg-[color:var(--color-cobalt)]/8 px-3 py-2 text-xs">
                      Name labels: <span className="font-[family-name:var(--font-hand)] text-sm">{o.labelName}</span> (+{formatINR(o.labelFee)})
                    </p>
                  )}
                  {o.bulkDiscount > 0 && <p className="text-xs font-semibold text-[color:var(--color-viridian)]" data-tabular>Saved {formatINR(o.bulkDiscount)} with bulk pricing</p>}
                  <BuyAgainButton orderId={o.id} className="w-full" />
                  <Link href={`/orders/${o.id}`} className="btn btn-ghost btn-sm w-full">
                    View receipt
                  </Link>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
