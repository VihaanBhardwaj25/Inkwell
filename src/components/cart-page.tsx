"use client";

import { ShoppingBag } from "lucide-react";
import Link from "next/link";
import { CartLineRow, TotalsRows } from "./cart-drawer";
import { NameLabelEditor } from "./name-label";
import { useCart } from "./providers";

export function CartPageView() {
  const { cart, totals } = useCart();
  return (
    <div className="mx-auto max-w-[76rem] px-5 pt-10" data-testid="cart-page">
      <h1 className="text-[2.6rem] leading-tight">Your cart</h1>
      {cart.lines.length === 0 ? (
        <div className="paper-card mt-8 p-10 text-center">
          <ShoppingBag className="mx-auto text-[color:var(--color-graphite)]" />
          <p className="mt-3 font-display text-2xl">Nothing here yet</p>
          <p className="mt-1 text-[color:var(--color-graphite)]">Your cart is saved to your account and follows you across devices.</p>
          <div className="mt-6 flex justify-center gap-2">
            <Link href="/class-lists" className="btn btn-ghost">
              Class lists
            </Link>
            <Link href="/shop" className="btn btn-ink">
              Start shopping
            </Link>
          </div>
        </div>
      ) : (
        <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_22rem]">
          <ul className="space-y-3">
            {cart.lines.map((l) => (
              <CartLineRow key={l.productId} line={l} />
            ))}
          </ul>
          <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
            <NameLabelEditor variant="page" />
            <div className="paper-card p-5">
              <TotalsRows />
              <Link href="/checkout" className="btn btn-primary mt-5 w-full" data-testid="cart-checkout">
                Checkout
              </Link>
              {totals.amountToFreeShipping > 0 && (
                <p className="mt-3 text-center text-xs text-[color:var(--color-graphite)]">Add a little more for free delivery over ₹499.</p>
              )}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
