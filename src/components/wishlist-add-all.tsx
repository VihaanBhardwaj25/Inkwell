"use client";

import { ShoppingBag } from "lucide-react";
import { useState } from "react";
import { useCart } from "./providers";

export function WishlistAddAll({ productIds }: { productIds: number[] }) {
  const { add } = useCart();
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      className="btn btn-primary"
      disabled={busy}
      data-testid="wishlist-add-all"
      onClick={async () => {
        setBusy(true);
        for (const [i, id] of productIds.entries()) await add(id, 1, { openDrawer: i === productIds.length - 1 });
        setBusy(false);
      }}
    >
      <ShoppingBag size={17} aria-hidden /> {busy ? "Adding…" : `Add ${productIds.length} in stock to cart`}
    </button>
  );
}
