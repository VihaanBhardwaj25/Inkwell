"use client";

import clsx from "clsx";
import { Loader2, RotateCcw } from "lucide-react";
import { useState } from "react";
import { useCart } from "./providers";

export function BuyAgainButton({ orderId, className, variant = "dark" }: { orderId: string; className?: string; variant?: "dark" | "secondary" | "primary" }) {
  const { buyAgain } = useCart();
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      className={clsx(
        "btn btn-sm min-h-[44px] !px-[1.15rem]",
        variant === "dark" && "btn-dark",
        variant === "secondary" && "btn-secondary",
        variant === "primary" && "btn-primary",
        className,
      )}
      disabled={busy}
      aria-busy={busy}
      onClick={async () => {
        setBusy(true);
        await buyAgain(orderId);
        setBusy(false);
      }}
      data-testid="buy-again"
    >
      {busy ? <Loader2 size={15} className="animate-spin" aria-hidden /> : <RotateCcw size={15} strokeWidth={2.2} aria-hidden />}
      {busy ? "Adding…" : "Buy again"}
    </button>
  );
}
