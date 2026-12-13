import Image from "next/image";
import Link from "next/link";
import type { getOrderForViewer } from "@/lib/orders";
import { formatINR } from "@/lib/money";
import { LabelPreview } from "./name-label";
import { StatusTrack } from "./order-status";

type FullOrder = NonNullable<Awaited<ReturnType<typeof getOrderForViewer>>>;

export function Receipt({ order, linkProducts = true }: { order: FullOrder; linkProducts?: boolean }) {
  return (
    <div className="relative" data-testid="receipt">
      <div className="rounded-t-[18px] bg-[color:var(--color-paper)] px-5 pb-6 pt-6 shadow-[var(--shadow-paper)] sm:px-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="font-display text-2xl">InkWell</p>
            <p className="text-xs text-[color:var(--color-graphite)]">Stationery &amp; Art Supplies · Bengaluru</p>
          </div>
          <div className="text-right text-sm" data-tabular>
            <p className="font-semibold" data-testid="receipt-number">{order.orderNumber}</p>
            <p className="text-[color:var(--color-graphite)]">
              {order.createdAt.toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" })}
            </p>
          </div>
        </div>

        <div className="mt-6">
          <StatusTrack status={order.status} />
        </div>

        <table className="mt-7 w-full text-sm" data-tabular>
          <thead>
            <tr className="border-b border-dashed border-[color:var(--color-ink)]/20 text-left text-xs text-[color:var(--color-graphite)]">
              <th className="pb-2 font-medium">Item</th>
              <th className="pb-2 text-right font-medium">Qty</th>
              <th className="hidden pb-2 text-right font-medium sm:table-cell">Price</th>
              <th className="pb-2 text-right font-medium">Amount</th>
            </tr>
          </thead>
          <tbody>
            {order.items.map((i) => (
              <tr key={i.id} className="border-b border-dashed border-[color:var(--color-ink)]/10 align-top" data-testid="receipt-line">
                <td className="py-3 pr-2">
                  <div className="flex gap-3">
                    <span className="relative hidden h-11 w-11 shrink-0 overflow-hidden rounded-[8px] bg-[color:var(--color-linen)] sm:block">
                      <Image src={i.imageUrl} alt="" fill sizes="44px" className="object-cover" />
                    </span>
                    <span>
                      {linkProducts && i.slug ? (
                        <Link href={`/products/${i.slug}`} className="font-medium hover:underline">{i.name}</Link>
                      ) : (
                        <span className="font-medium">{i.name}</span>
                      )}
                      <span className="block text-xs text-[color:var(--color-graphite)]">{i.brand}</span>
                      {i.discount > 0 && (
                        <span className="mt-1 inline-block text-xs" data-testid="receipt-bulk">
                          <span className="highlight font-semibold">10% bulk discount</span>{" "}
                          <span className="text-[color:var(--color-viridian)]">−{formatINR(i.discount)}</span>
                        </span>
                      )}
                    </span>
                  </div>
                </td>
                <td className="py-3 text-right">{i.quantity}</td>
                <td className="hidden py-3 text-right sm:table-cell">{formatINR(i.unitPrice)}</td>
                <td className="py-3 text-right">
                  {i.discount > 0 && <span className="block text-xs text-[color:var(--color-faint)] line-through">{formatINR(i.unitPrice * i.quantity)}</span>}
                  <span className="font-semibold">{formatINR(i.lineTotal)}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <dl className="ml-auto mt-5 max-w-xs space-y-1.5 text-sm" data-tabular data-testid="receipt-totals">
          <div className="flex justify-between"><dt className="text-[color:var(--color-graphite)]">Items subtotal</dt><dd>{formatINR(order.itemsSubtotal)}</dd></div>
          {order.bulkDiscount > 0 && (
            <div className="flex justify-between text-[color:var(--color-viridian)]"><dt>Bulk discount</dt><dd>−{formatINR(order.bulkDiscount)}</dd></div>
          )}
          {order.labelFee > 0 && (
            <div className="flex justify-between"><dt className="text-[color:var(--color-graphite)]">Name labels</dt><dd>{formatINR(order.labelFee)}</dd></div>
          )}
          <div className="flex justify-between"><dt className="text-[color:var(--color-graphite)]">Delivery</dt><dd>{order.shippingFee ? formatINR(order.shippingFee) : "Free"}</dd></div>
          <div className="flex justify-between border-t border-[color:var(--color-ink)]/15 pt-2 text-base font-semibold"><dt>Total paid (test)</dt><dd data-testid="receipt-total">{formatINR(order.total)}</dd></div>
        </dl>

        <div className="mt-8 grid gap-6 border-t border-dashed border-[color:var(--color-ink)]/20 pt-6 text-sm sm:grid-cols-2">
          <div>
            <p className="mb-1 font-semibold">Ship to</p>
            <p className="text-[color:var(--color-ink-soft)]">
              {order.fullName}
              <br />
              {order.addressLine1}
              {order.addressLine2 && (<><br />{order.addressLine2}</>)}
              <br />
              {order.city}, {order.state} {order.pincode}
              <br />
              <span data-tabular>+91 {order.phone}</span>
            </p>
          </div>
          <div>
            <p className="mb-1 font-semibold">Payment</p>
            <p className="text-[color:var(--color-ink-soft)]">{order.paymentMethod}</p>
            <p className="text-xs text-[color:var(--color-faint)]" data-tabular>Ref {order.paymentRef} · simulated, no money charged</p>
            {order.labelName && (
              <div className="mt-4" data-testid="receipt-label">
                <p className="mb-2 font-semibold">Name labels (+{formatINR(order.labelFee)})</p>
                <LabelPreview name={order.labelName} compact />
              </div>
            )}
          </div>
        </div>
      </div>
      <div aria-hidden className="perforated h-4 bg-[color:var(--color-paper)]" style={{ transform: "rotate(180deg)" }} />
    </div>
  );
}
