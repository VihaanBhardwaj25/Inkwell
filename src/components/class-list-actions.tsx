"use client";

import clsx from "clsx";
import { Check, ShoppingBag } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { useCart } from "./providers";

export function AddClassListButton({ classListId, className, label = "Add whole list to cart" }: { classListId: number; className?: string; label?: string }) {
  const { addClassList } = useCart();
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  return (
    <button
      type="button"
      className={clsx("btn btn-primary relative min-h-11 overflow-hidden disabled:opacity-80", state === "done" && "!bg-success", className)}
      disabled={state === "busy"}
      aria-live="polite"
      onClick={async () => {
        setState("busy");
        const ok = await addClassList(classListId);
        setState(ok ? "done" : "idle");
        if (ok) setTimeout(() => setState("idle"), 2500);
      }}
      data-testid="add-class-list"
    >
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={state}
          className="inline-flex items-center gap-2"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
        >
          {state === "busy" ? (
            <span aria-hidden className="h-4 w-4 animate-spin rounded-full border-2 border-white/35 border-t-white" />
          ) : state === "done" ? (
            <Check size={17} strokeWidth={2.4} aria-hidden />
          ) : (
            <ShoppingBag size={17} aria-hidden />
          )}
          {state === "busy" ? "Adding…" : state === "done" ? "Added" : label}
        </motion.span>
      </AnimatePresence>
    </button>
  );
}
