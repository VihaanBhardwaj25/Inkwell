"use client";

import clsx from "clsx";
import { Check, ShoppingBag } from "lucide-react";
import { useState } from "react";
import { formatINR } from "@/lib/money";
import { BULK_MIN_QTY, priceLine } from "@/lib/pricing";
import { useCart } from "./providers";
import { QuantityStepper } from "./ui";

export function BuyBox({ productId, price, stock, name }: { productId: number; price: number; stock: number; name: string }) {
  const { add, cart, pendingIds } = useCart();
  const [qty, setQty] = useState(1);
  const [justAdded, setJustAdded] = useState(false);
  const inCart = cart.lines.find((l) => l.productId === productId)?.quantity ?? 0;
  const out = stock <= 0;
  const max = Math.max(1, Math.min(99, stock));
  const p = priceLine(price, qty);

  return (
    <div className="space-y-4">
      <div className="rounded-[16px] bg-[color:var(--color-highlighter)]/25 p-4 shadow-[inset_0_0_0_1px_rgb(201_146_43/0.25)]" data-testid="bulk-callout">
        <p className="font-semibold">
          <span className="highlight">Buy 10+ for 10% off</span>
        </p>
        <p className="mt-1 text-sm text-[color:var(--color-ink-soft)]">
          Applied automatically to this line in your cart — 10 of these would cost {formatINR(priceLine(price, BULK_MIN_QTY).total)} instead of {formatINR(price * BULK_MIN_QTY)}.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <QuantityStepper value={qty} onChange={setQty} max={max} disabled={out} />
        <button
          type="button"
          className="btn btn-primary min-w-[12rem] flex-1"
          disabled={out || pendingIds.has(productId)}
          onClick={async () => {
            const ok = await add(productId, qty, { openDrawer: true });
            if (ok) {
              setJustAdded(true);
              setTimeout(() => setJustAdded(false), 2000);
            }
          }}
          data-testid="add-to-cart"
        >
          {justAdded ? <Check size={18} /> : <ShoppingBag size={18} />}
          {out ? "Out of stock" : justAdded ? "Added" : `Add to cart · ${formatINR(p.total)}`}
        </button>
      </div>
      <div className="min-h-[1.25rem] text-sm" data-tabular aria-live="polite">
        {p.bulkApplied ? (
          <p className="text-[color:var(--color-viridian)]" data-testid="pdp-bulk-applied">
            <span className="mr-1 text-[color:var(--color-faint)] line-through">{formatINR(p.gross)}</span>
            10% bulk discount applied — you save {formatINR(p.discount)}
          </p>
        ) : !out && qty >= 5 ? (
          <p className="text-[color:var(--color-graphite)]">
            {p.unitsToBulk} more to unlock the bulk discount.
          </p>
        ) : null}
        {inCart > 0 && <p className={clsx("text-[color:var(--color-graphite)]", p.bulkApplied && "mt-1")}>{inCart} already in your cart.</p>}
      </div>
      <span className="sr-only">{name}</span>
    </div>
  );
}
