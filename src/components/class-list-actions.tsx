"use client";

import clsx from "clsx";
import { Check, ListPlus } from "lucide-react";
import { useState } from "react";
import { useCart } from "./providers";

export function AddClassListButton({ classListId, className, label = "Add whole list to cart" }: { classListId: number; className?: string; label?: string }) {
  const { addClassList } = useCart();
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  return (
    <button
      type="button"
      className={clsx("btn btn-ink", className)}
      disabled={state === "busy"}
      onClick={async () => {
        setState("busy");
        const ok = await addClassList(classListId);
        setState(ok ? "done" : "idle");
        if (ok) setTimeout(() => setState("idle"), 2500);
      }}
      data-testid="add-class-list"
    >
      {state === "done" ? <Check size={17} /> : <ListPlus size={17} />}
      {state === "busy" ? "Adding…" : state === "done" ? "Added" : label}
    </button>
  );
}
