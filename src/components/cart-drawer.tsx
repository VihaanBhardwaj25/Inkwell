"use client";

import clsx from "clsx";
import { AlertTriangle, PiggyBank, ShoppingBag, Trash2, Truck, X } from "lucide-react";
import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { formatINR } from "@/lib/money";
import { BULK_MIN_QTY, FREE_SHIPPING_MIN, priceLine } from "@/lib/pricing";
import type { CartLine } from "@/lib/types";
import { NameLabelEditor } from "./name-label";
import { ProductImage } from "./product-image";
import { useCart } from "./providers";
import { QuantityStepper, Sheet } from "./ui";

export function CartDrawer() {
  const { isOpen, close, cart, totals, count, notice, dismissNotice, user } = useCart();
  return (
    <Sheet
      open={isOpen}
      onClose={close}
      title={
        <span className="flex items-baseline gap-2">
          Your cart <span className="font-sans text-sm font-medium text-[color:var(--color-graphite)]" data-tabular>{count} item{count === 1 ? "" : "s"}</span>
        </span>
      }
      testId="cart-drawer"
      footer={
        cart.lines.length > 0 ? (
          <div className="space-y-3">
            <TotalsRows />
            <div className="grid grid-cols-[1fr_1.4fr] gap-2">
              <Link href="/cart" className="btn btn-ghost" onClick={close}>
                View cart
              </Link>
              <Link href="/checkout" className="btn btn-primary" onClick={close} data-testid="drawer-checkout">
                Checkout · <span data-tabular>{formatINR(totals.total)}</span>
              </Link>
            </div>
          </div>
        ) : undefined
      }
    >
      <div className="space-y-4 p-5">
        {notice && (
          <div role="status" className="flex gap-3 rounded-[14px] bg-[color:var(--color-ochre)]/15 p-3.5 text-sm" data-testid="cart-notice">
            <AlertTriangle size={18} className="mt-0.5 shrink-0 text-[#8a5a00]" />
            <div className="flex-1">
              <p className="font-semibold">{notice.title}</p>
              <ul className="mt-1 space-y-0.5 text-[color:var(--color-ink-soft)]">
                {notice.lines.map((l) => (
                  <li key={l}>{l}</li>
                ))}
              </ul>
            </div>
            <button type="button" onClick={dismissNotice} aria-label="Dismiss" className="self-start rounded-full p-1 hover:bg-black/5">
              <X size={14} />
            </button>
          </div>
        )}

        {cart.lines.length === 0 ? (
          <div className="py-10 text-center">
            <div className="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-full bg-[color:var(--color-paper)]">
              <ShoppingBag className="text-[color:var(--color-graphite)]" />
            </div>
            <p className="font-display text-xl">Your cart is empty</p>
            <p className="mx-auto mt-1 max-w-xs text-sm text-[color:var(--color-graphite)]">
              {user ? "Start with a ready-made class list, or describe what you need to the AI Kit Builder." : "Log in to see the cart saved to your account."}
            </p>
            <div className="mt-5 flex justify-center gap-2">
              <Link href="/class-lists" onClick={close} className="btn btn-ghost btn-sm">
                Browse class lists
              </Link>
              <Link href="/shop" onClick={close} className="btn btn-ink btn-sm">
                Shop all
              </Link>
            </div>
          </div>
        ) : (
          <>
            <SavingsMeter />
            <ul className="space-y-3" data-testid="drawer-lines">
              {cart.lines.map((l) => (
                <CartLineRow key={l.productId} line={l} compact />
              ))}
            </ul>
            <NameLabelEditor variant="drawer" />
          </>
        )}
      </div>
    </Sheet>
  );
}

export function CartLineRow({ line, compact }: { line: CartLine; compact?: boolean }) {
  const { setQuantity, remove, pendingIds } = useCart();
  const p = priceLine(line.unitPrice, line.quantity);
  const pending = pendingIds.has(line.productId);
  const max = Math.min(99, Math.max(line.stock, line.quantity));
  return (
    <li className={clsx("rounded-[16px] bg-[color:var(--color-paper)] p-3 shadow-[inset_0_0_0_1px_rgb(24_34_63/0.06)] transition", pending && "opacity-70")} data-testid="cart-line" data-product-id={line.productId}>
      <div className="flex gap-3">
        <Link href={`/products/${line.slug}`} className="relative h-20 w-20 shrink-0 overflow-hidden rounded-[12px] bg-[color:var(--color-linen)]">
          <ProductImage src={line.imageUrl} alt={line.name} sizes="80px" />
        </Link>
        <div className="min-w-0 flex-1">
          <div className="flex items-start gap-2">
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-[color:var(--color-graphite)]">{line.brand}</p>
              <Link href={`/products/${line.slug}`} className="line-clamp-2 text-[0.9375rem] font-medium leading-snug hover:underline">
                {line.name}
              </Link>
            </div>
            <button type="button" onClick={() => remove(line.productId)} className="rounded-full p-1.5 text-[color:var(--color-graphite)] hover:bg-black/5 hover:text-[color:var(--color-danger)]" aria-label={`Remove ${line.name}`}>
              <Trash2 size={15} />
            </button>
          </div>
          <div className="mt-2 flex flex-wrap items-end justify-between gap-2">
            <QuantityStepper size="sm" value={line.quantity} max={max} onChange={(v) => setQuantity(line.productId, v)} label={`Quantity of ${line.name}`} />
            <div className="text-right" data-tabular>
              {p.bulkApplied ? (
                <>
                  <span className="mr-1.5 text-xs text-[color:var(--color-faint)] line-through" data-testid="line-original">{formatINR(p.gross)}</span>
                  <span className="font-semibold" data-testid="line-total">{formatINR(p.total)}</span>
                </>
              ) : (
                <span className="font-semibold" data-testid="line-total">{formatINR(p.total)}</span>
              )}
              <p className="text-xs text-[color:var(--color-graphite)]">{formatINR(line.unitPrice)} each</p>
            </div>
          </div>
        </div>
      </div>
      {p.bulkApplied ? (
        <p className="mt-2.5 flex items-center gap-2 text-sm" data-testid="bulk-applied">
          <span className="highlight font-semibold">10% bulk discount</span>
          <span className="text-[color:var(--color-viridian)]">You save {formatINR(p.discount)}</span>
        </p>
      ) : (
        p.unitsToBulk <= 5 &&
        line.stock >= BULK_MIN_QTY && (
          <BulkNudge units={p.unitsToBulk} saving={p.potentialSaving} quantity={line.quantity} compact={compact} />
        )
      )}
    </li>
  );
}

function BulkNudge({ units, saving, quantity }: { units: number; saving: number; quantity: number; compact?: boolean }) {
  return (
    <div className="mt-2.5" data-testid="bulk-nudge">
      <div className="flex items-center justify-between text-xs">
        <span className="text-[color:var(--color-ink-soft)]">
          Add <b>{units} more</b> to unlock 10% off
        </span>
        <span className="font-semibold text-[color:var(--color-viridian)]">save {formatINR(saving)}</span>
      </div>
      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[color:var(--color-ink)]/8">
        <div className="h-full rounded-full bg-[color:var(--color-highlighter)] transition-[width] duration-500" style={{ width: `${(quantity / BULK_MIN_QTY) * 100}%` }} />
      </div>
    </div>
  );
}

const BUDGET_KEY = "inkwell:budget";
function subscribeBudget(cb: () => void) {
  window.addEventListener("storage", cb);
  window.addEventListener("inkwell:budget", cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener("inkwell:budget", cb);
  };
}
const readBudget = () => window.localStorage.getItem(BUDGET_KEY);

/** Bonus: live budget meter + running bulk savings, saved per browser. */
function SavingsMeter() {
  const { totals } = useCart();
  const stored = useSyncExternalStore(subscribeBudget, readBudget, () => null);
  const budget = stored ? Number(stored) || null : null;
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");

  const saveBudget = () => {
    const rupees = Number(draft.replace(/[^\d.]/g, ""));
    const paise = rupees > 0 ? Math.round(rupees * 100) : null;
    if (paise) window.localStorage.setItem(BUDGET_KEY, String(paise));
    else window.localStorage.removeItem(BUDGET_KEY);
    window.dispatchEvent(new Event("inkwell:budget"));
    setEditing(false);
  };

  const ratio = budget ? totals.total / budget : 0;
  const over = budget !== null && totals.total > budget;
  const shipRatio = Math.min(1, totals.merchandiseTotal / FREE_SHIPPING_MIN);

  return (
    <div className="rounded-[16px] bg-[color:var(--color-ink)] p-4 text-[color:var(--color-paper)]" data-testid="savings-meter">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm">
          <PiggyBank size={17} className="text-[color:var(--color-highlighter)]" />
          {totals.bulkDiscount > 0 ? (
            <span>
              Bulk savings so far <b className="text-[color:var(--color-highlighter)]" data-tabular>{formatINR(totals.bulkDiscount)}</b>
            </span>
          ) : (
            <span>Buy 10+ of any item for 10% off that line</span>
          )}
        </div>
      </div>

      <div className="mt-3.5">
        <div className="flex items-center justify-between text-xs">
          {budget ? (
            <span data-tabular>
              {formatINR(totals.total)} of {formatINR(budget)} budget
            </span>
          ) : (
            <span className="text-white/70">Set a budget to track your spend</span>
          )}
          {editing ? null : (
            <button type="button" className="font-semibold text-[color:var(--color-highlighter)] underline-offset-2 hover:underline" onClick={() => { setDraft(budget ? String(budget / 100) : ""); setEditing(true); }}>
              {budget ? "Change" : "Set budget"}
            </button>
          )}
        </div>
        {editing ? (
          <form
            className="mt-2 flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              saveBudget();
            }}
          >
            <span className="relative flex-1">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-[color:var(--color-graphite)]">₹</span>
              <input autoFocus inputMode="numeric" className="field !py-2 pl-7 text-sm" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="1000" aria-label="Budget in rupees" />
            </span>
            <button className="btn btn-sm bg-[color:var(--color-highlighter)] text-[color:var(--color-ink)]">Save</button>
          </form>
        ) : budget ? (
          <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-white/15">
            <div className={clsx("h-full rounded-full transition-[width] duration-500", over ? "bg-[#ff8a65]" : "bg-[color:var(--color-highlighter)]")} style={{ width: `${Math.min(100, ratio * 100)}%` }} />
          </div>
        ) : null}
        {over && <p className="mt-1.5 text-xs text-[#ffb59f]">{formatINR(totals.total - (budget ?? 0))} over budget</p>}
      </div>

      <div className="mt-3.5 flex items-center gap-2 text-xs">
        <Truck size={15} className="shrink-0 text-white/70" />
        <div className="flex-1">
          {totals.amountToFreeShipping > 0 ? (
            <span>
              {formatINR(totals.amountToFreeShipping)} more for free delivery
            </span>
          ) : (
            <span>Free delivery unlocked</span>
          )}
          <div className="mt-1 h-1 overflow-hidden rounded-full bg-white/15">
            <div className="h-full rounded-full bg-white/70 transition-[width] duration-500" style={{ width: `${shipRatio * 100}%` }} />
          </div>
        </div>
      </div>
    </div>
  );
}

export function TotalsRows({ className }: { className?: string }) {
  const { totals, cart } = useCart();
  return (
    <dl className={clsx("space-y-1.5 text-sm", className)} data-tabular data-testid="cart-totals">
      <div className="flex justify-between">
        <dt className="text-[color:var(--color-graphite)]">Items ({totals.itemCount})</dt>
        <dd>{formatINR(totals.itemsSubtotal)}</dd>
      </div>
      {totals.bulkDiscount > 0 && (
        <div className="flex justify-between text-[color:var(--color-viridian)]">
          <dt>Bulk discount (10+ items)</dt>
          <dd data-testid="totals-bulk">−{formatINR(totals.bulkDiscount)}</dd>
        </div>
      )}
      {totals.labelFee > 0 && (
        <div className="flex justify-between">
          <dt className="text-[color:var(--color-graphite)]">Name labels “{cart.labelName}”</dt>
          <dd data-testid="totals-label">{formatINR(totals.labelFee)}</dd>
        </div>
      )}
      <div className="flex justify-between">
        <dt className="text-[color:var(--color-graphite)]">Delivery</dt>
        <dd>{totals.shippingFee ? formatINR(totals.shippingFee) : "Free"}</dd>
      </div>
      <div className="flex justify-between border-t border-[color:var(--color-ink)]/10 pt-2 text-base font-semibold">
        <dt>Total</dt>
        <dd data-testid="totals-total">{formatINR(totals.total)}</dd>
      </div>
    </dl>
  );
}
