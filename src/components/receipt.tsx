import Link from "next/link";
import type { getOrderForViewer } from "@/lib/orders";
import { formatINR } from "@/lib/money";
import { InkWellMark } from "./logo";
import { LabelPreview } from "./name-label";
import { StatusTrack } from "./order-status";
import { ProductImage } from "./product-image";

type FullOrder = NonNullable<Awaited<ReturnType<typeof getOrderForViewer>>>;

export function Receipt({ order, linkProducts = true }: { order: FullOrder; linkProducts?: boolean }) {
  const itemCount = order.items.reduce((s, i) => s + i.quantity, 0);
  return (
    <article className="card rounded-[28px] px-5 py-7 sm:p-10" data-testid="receipt">
      {/* Header */}
      <header className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
        <div>
          <p className="flex items-center gap-1.5 text-[19px] font-semibold leading-none tracking-[-0.035em]">
            <InkWellMark size={20} className="text-accent-deep" />
            InkWell
          </p>
          <p className="t-micro mt-2 text-ink-3">Stationery &amp; Art Supplies · Pune</p>
        </div>
        <div className="text-left sm:text-right">
          <p className="t-micro text-ink-3">Order number</p>
          <p className="mt-0.5 text-[17px] font-semibold tracking-[-0.015em]" data-testid="receipt-number">
            {order.orderNumber}
          </p>
          <p className="t-small text-ink-2" data-tabular>
            {order.createdAt.toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" })}
          </p>
        </div>
      </header>

      {/* Status */}
      <div className="mt-9 rounded-[20px] bg-tile px-3 pb-5 pt-6 sm:px-6">
        <StatusTrack status={order.status} />
      </div>

      {/* Items */}
      <table className="mt-9 w-full border-collapse text-[15px]">
        <caption className="sr-only">
          Items in order {order.orderNumber}
        </caption>
        <thead>
          <tr className="border-b border-hair text-left text-[13px] text-ink-3">
            <th scope="col" className="pb-3 font-medium">
              Item
            </th>
            <th scope="col" className="hidden w-16 pb-3 text-right font-medium sm:table-cell">
              Qty
            </th>
            <th scope="col" className="hidden w-28 pb-3 text-right font-medium sm:table-cell">
              Price
            </th>
            <th scope="col" className="w-[84px] pb-3 text-right font-medium sm:w-32">
              Amount
            </th>
          </tr>
        </thead>
        <tbody>
          {order.items.map((i) => (
            <tr key={i.id} className="border-b border-hair align-top" data-testid="receipt-line">
              <td className="py-4 pr-2 sm:pr-3">
                <div className="flex gap-3 sm:gap-3.5">
                  <span className="relative block h-12 w-12 shrink-0 overflow-hidden rounded-[12px] bg-tile sm:h-14 sm:w-14 sm:rounded-[14px]">
                    <ProductImage src={i.imageUrl} alt="" sizes="56px" />
                  </span>
                  <span className="min-w-0 pt-0.5">
                    {linkProducts && i.slug ? (
                      <Link href={`/products/${i.slug}`} className="font-medium leading-snug tracking-[-0.012em] hover:underline hover:underline-offset-2">
                        {i.name}
                      </Link>
                    ) : (
                      <span className="font-medium leading-snug tracking-[-0.012em]">{i.name}</span>
                    )}
                    <span className="block text-[13px] text-ink-3">{i.brand}</span>
                    <span className="block text-[13px] text-ink-2 sm:hidden" data-tabular>
                      Qty {i.quantity} · {formatINR(i.unitPrice)} each
                    </span>
                    {i.discount > 0 && (
                      <span className="mt-1 block text-[13px] font-medium text-success" data-testid="receipt-bulk" data-tabular>
                        10% bulk discount −{formatINR(i.discount)}
                      </span>
                    )}
                  </span>
                </div>
              </td>
              <td className="hidden py-4 pt-[18px] text-right sm:table-cell" data-tabular>
                {i.quantity}
              </td>
              <td className="hidden py-4 pt-[18px] text-right text-ink-2 sm:table-cell" data-tabular>
                {formatINR(i.unitPrice)}
              </td>
              <td className="py-4 pt-[18px] text-right" data-tabular>
                {i.discount > 0 && <span className="block text-[13px] text-ink-3 line-through">{formatINR(i.unitPrice * i.quantity)}</span>}
                <span className="font-semibold">{formatINR(i.lineTotal)}</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Totals */}
      <dl className="ml-auto mt-6 max-w-[380px] text-[15px]" data-tabular data-testid="receipt-totals">
        <div className="flex justify-between gap-4 py-1">
          <dt className="text-ink-2">
            Items subtotal · {itemCount} item{itemCount === 1 ? "" : "s"}
          </dt>
          <dd>{formatINR(order.itemsSubtotal)}</dd>
        </div>
        {order.bulkDiscount > 0 && (
          <div className="flex justify-between gap-4 py-1 text-success">
            <dt>Bulk discount</dt>
            <dd>−{formatINR(order.bulkDiscount)}</dd>
          </div>
        )}
        {order.labelFee > 0 && (
          <div className="flex justify-between gap-4 py-1">
            <dt className="text-ink-2">Name labels</dt>
            <dd>{formatINR(order.labelFee)}</dd>
          </div>
        )}
        <div className="flex justify-between gap-4 py-1">
          <dt className="text-ink-2">Delivery</dt>
          <dd>{order.shippingFee ? formatINR(order.shippingFee) : "Free"}</dd>
        </div>
        <div className="mt-3 flex items-baseline justify-between gap-4 border-t border-hair pt-4 text-[21px] font-semibold tracking-[-0.022em]">
          <dt>
            Total paid <span className="text-[13px] font-normal tracking-normal text-ink-3">(test)</span>
          </dt>
          <dd data-testid="receipt-total">{formatINR(order.total)}</dd>
        </div>
      </dl>

      {/* Details */}
      <div className="mt-10 grid gap-8 border-t border-hair pt-8 text-[15px] sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <h3 className="text-[13px] font-medium text-ink-3">Ship to</h3>
          <p className="mt-2 leading-relaxed">
            <span className="font-medium">{order.fullName}</span>
            <br />
            <span className="text-ink-2">
              {order.addressLine1}
              {order.addressLine2 && (
                <>
                  <br />
                  {order.addressLine2}
                </>
              )}
              <br />
              {order.city}, {order.state} {order.pincode}
              <br />
              <span data-tabular>+91 {order.phone}</span>
            </span>
          </p>
        </div>
        <div>
          <h3 className="text-[13px] font-medium text-ink-3">Payment</h3>
          <p className="mt-2 font-medium">{order.paymentMethod}</p>
          <p className="t-small mt-0.5 text-ink-2" data-tabular>
            Ref {order.paymentRef}
          </p>
          <p className="t-small text-ink-3">Simulated. No money was charged.</p>
        </div>
        {order.labelName && (
          <div className="sm:col-span-2 lg:col-span-1" data-testid="receipt-label">
            <h3 className="text-[13px] font-medium text-ink-3">
              Name labels <span data-tabular>· {formatINR(order.labelFee)}</span>
            </h3>
            <div className="mt-3">
              <LabelPreview name={order.labelName} compact />
            </div>
          </div>
        )}
      </div>
    </article>
  );
}
