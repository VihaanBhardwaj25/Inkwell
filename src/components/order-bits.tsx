"use client";

import clsx from "clsx";
import { RotateCcw } from "lucide-react";
import { useState } from "react";
import { useCart } from "./providers";

export function BuyAgainButton({ orderId, className }: { orderId: string; className?: string }) {
  const { buyAgain } = useCart();
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      className={clsx("btn btn-ink btn-sm", className)}
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        await buyAgain(orderId);
        setBusy(false);
      }}
      data-testid="buy-again"
    >
      <RotateCcw size={15} />
      {busy ? "Adding…" : "Buy again"}
    </button>
  );
}
