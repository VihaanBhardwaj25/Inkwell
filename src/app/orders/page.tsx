import { BadgePercent, CircleAlert, Package, Tag } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { BuyAgainButton } from "@/components/order-bits";
import { StatusPill } from "@/components/order-status";
import { ProductImage } from "@/components/product-image";
import { requireUser } from "@/lib/auth";
import { formatINR } from "@/lib/money";
import { listOrdersForUser } from "@/lib/orders";

export const metadata: Metadata = { title: "My orders" };

const MAX_THUMBS = 6;

export default async function OrdersPage() {
  const user = await requireUser("/orders");
  const orders = await listOrdersForUser(user.id);
  return (
    <div className="mx-auto w-full max-w-[1040px] px-5 pb-24 pt-10 sm:px-6 sm:pb-32 sm:pt-16">
      <header className="animate-fade-up">
        <h1 className="t-headline">Your orders.</h1>
        <p className="t-lead mt-3">Track deliveries, view receipts and reorder in one click.</p>
      </header>

      {orders.length === 0 ? (
        <div className="mt-10 flex flex-col items-center rounded-[28px] bg-tile px-6 py-16 text-center sm:py-20">
          <span className="grid h-[72px] w-[72px] place-items-center rounded-full bg-paper">
            <Package size={30} strokeWidth={1.5} className="text-ink-2" />
          </span>
          <p className="t-title mt-6">No orders yet.</p>
          <p className="mt-2 max-w-[380px] text-[17px] text-ink-2">When you check out, your receipts appear here, ready to reorder.</p>
          <Link href="/shop" className="btn btn-primary mt-8 min-h-[50px] min-w-[200px]">
            Start shopping
          </Link>
        </div>
      ) : (
        <ul className="mt-10 space-y-5 sm:mt-12" data-testid="order-list">
          {orders.map((o, idx) => {
            const units = o.items.reduce((s, i) => s + i.quantity, 0);
            const unavailable = o.items.filter((i) => i.stock === 0);
            const extra = o.items.length - MAX_THUMBS;
            return (
              <li
                key={o.id}
                className="card animate-fade-up overflow-hidden rounded-[28px]"
                style={{ animationDelay: `${Math.min(idx, 6) * 70}ms` }}
                data-testid="order-card"
              >
                <div className="px-5 pb-5 pt-6 sm:px-8 sm:pb-6 sm:pt-7">
                  {/* Header */}
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                        <h2 className="font-mono text-[18px] font-semibold tracking-[-0.02em] sm:text-[20px]">
                          {o.orderNumber}
                        </h2>
                        <StatusPill status={o.status} />
                      </div>
                      <p className="t-small mt-1 text-ink-2" data-tabular>
                        Placed {o.createdAt.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })} · {units} item
                        {units === 1 ? "" : "s"}
                      </p>
                    </div>
                    <div className="shrink-0 text-right" data-tabular>
                      <p className="text-[19px] font-semibold tracking-[-0.02em] sm:text-[21px]">{formatINR(o.total)}</p>
                      <p className="t-micro text-ink-3">Total</p>
                    </div>
                  </div>

                  {/* Thumbnails */}
                  <ul className="mt-5 flex flex-wrap gap-2.5" aria-label="Items">
                    {o.items.slice(0, MAX_THUMBS).map((i, k) => (
                      <li key={k} className="relative h-16 w-16 overflow-hidden rounded-[14px] bg-tile sm:h-[76px] sm:w-[76px] sm:rounded-[16px]" title={`${i.name} × ${i.quantity}`}>
                        <ProductImage src={i.imageUrl} alt={i.name} sizes="76px" className={i.stock === 0 ? "opacity-45 grayscale" : undefined} />
                        {i.quantity > 1 && (
                          <span className="absolute bottom-1 right-1 rounded-full bg-paper/90 px-1.5 py-[1px] text-[11px] font-semibold text-ink backdrop-blur" data-tabular>
                            ×{i.quantity}
                          </span>
                        )}
                      </li>
                    ))}
                    {extra > 0 && (
                      <li className="grid h-16 w-16 place-items-center rounded-[14px] bg-tile text-[15px] font-semibold text-ink-2 sm:h-[76px] sm:w-[76px] sm:rounded-[16px]" data-tabular>
                        +{extra}
                      </li>
                    )}
                  </ul>
                  <p className="t-small mt-3 line-clamp-2 text-ink-2">
                    {o.items.map((i, k) => (
                      <span key={k}>
                        {k > 0 && ", "}
                        {i.name}
                        {i.quantity > 1 && <span className="text-ink-3" data-tabular> ×{i.quantity}</span>}
                      </span>
                    ))}
                  </p>
                </div>

                {/* Highlights + actions */}
                <div className="flex flex-col gap-4 border-t border-hair px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:px-8">
                  {o.labelName || o.bulkDiscount > 0 || unavailable.length > 0 ? (
                    <div className="flex min-w-0 flex-wrap gap-2">
                      {o.bulkDiscount > 0 && (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-success/[0.08] px-3 py-1.5 text-[13px] font-medium text-success" data-tabular>
                          <BadgePercent size={14} strokeWidth={2} aria-hidden />
                          Saved {formatINR(o.bulkDiscount)} with bulk pricing
                        </span>
                      )}
                      {o.labelName && (
                        <span className="inline-flex max-w-full items-center gap-1.5 rounded-full bg-tile px-3 py-1.5 text-[13px] text-ink-2">
                          <Tag size={14} strokeWidth={2} className="shrink-0" aria-hidden />
                          <span className="truncate">
                            Name labels · <span className="font-medium text-ink">{o.labelName}</span>
                          </span>
                        </span>
                      )}
                      {unavailable.length > 0 && (
                        <span className="inline-flex max-w-full items-start gap-1.5 rounded-[14px] bg-warning/[0.07] px-3 py-1.5 text-[13px] leading-snug text-warning">
                          <CircleAlert size={14} strokeWidth={2} className="mt-[2px] shrink-0" aria-hidden />
                          <span>
                            {unavailable.length === 1 ? `${unavailable[0].name} is` : `${unavailable.length} items are`} now out of stock
                          </span>
                        </span>
                      )}
                    </div>
                  ) : (
                    <span aria-hidden className="hidden sm:block" />
                  )}
                  <div className="flex shrink-0 gap-2.5">
                    <Link href={`/orders/${o.id}`} className="btn btn-secondary btn-sm min-h-[44px] flex-1 sm:flex-none">
                      View receipt
                    </Link>
                    <BuyAgainButton orderId={o.id} className="flex-1 sm:flex-none" />
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
