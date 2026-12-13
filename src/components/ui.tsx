"use client";

import clsx from "clsx";
import { Minus, Plus, Star, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useId, useRef, type ReactNode } from "react";
import { stockState } from "@/lib/catalog";

export function Stars({ value, size = 14, className }: { value: number; size?: number; className?: string }) {
  return (
    <span className={clsx("inline-flex items-center gap-[2px]", className)} aria-label={`${value.toFixed(1)} out of 5 stars`} role="img">
      {[1, 2, 3, 4, 5].map((i) => {
        const fill = Math.max(0, Math.min(1, value - (i - 1)));
        return (
          <span key={i} className="relative inline-block" style={{ width: size, height: size }}>
            <Star aria-hidden size={size} className="absolute inset-0 text-[color:var(--color-ochre)]/30" fill="currentColor" strokeWidth={0} />
            <span className="absolute inset-0 overflow-hidden" style={{ width: `${fill * 100}%` }}>
              <Star aria-hidden size={size} className="text-[color:var(--color-ochre)]" fill="currentColor" strokeWidth={0} />
            </span>
          </span>
        );
      })}
    </span>
  );
}

export function StockBadge({ stock, className }: { stock: number; className?: string }) {
  const s = stockState(stock);
  return (
    <span
      className={clsx(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold",
        s.tone === "ok" && "bg-[color:var(--color-viridian)]/10 text-[color:var(--color-viridian)]",
        s.tone === "low" && "bg-[color:var(--color-ochre)]/15 text-[#8a5a00]",
        s.tone === "out" && "bg-[color:var(--color-danger)]/10 text-[color:var(--color-danger)]",
        className,
      )}
      data-testid="stock-badge"
    >
      <span
        aria-hidden
        className={clsx(
          "h-1.5 w-1.5 rounded-full",
          s.tone === "ok" && "bg-[color:var(--color-viridian)]",
          s.tone === "low" && "bg-[color:var(--color-ochre)] animate-pulse",
          s.tone === "out" && "bg-[color:var(--color-danger)]",
        )}
      />
      {s.label}
    </span>
  );
}

export function QuantityStepper({
  value,
  onChange,
  min = 1,
  max = 99,
  disabled,
  size = "md",
  label = "Quantity",
}: {
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  disabled?: boolean;
  size?: "sm" | "md";
  label?: string;
}) {
  const id = useId();
  const clamp = (n: number) => Math.max(min, Math.min(max, Math.round(n) || min));
  return (
    <div
      className={clsx(
        "inline-flex items-center rounded-[12px] bg-[color:var(--color-paper)] shadow-[inset_0_0_0_1.5px_rgb(24_34_63/0.14)]",
        size === "sm" ? "h-9" : "h-11",
      )}
    >
      <button
        type="button"
        aria-label={`Decrease ${label.toLowerCase()}`}
        className="grid h-full w-9 place-items-center rounded-l-[12px] text-[color:var(--color-ink)] transition hover:bg-black/5 disabled:opacity-30"
        onClick={() => onChange(clamp(value - 1))}
        disabled={disabled || value <= min}
      >
        <Minus size={15} />
      </button>
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <input
        id={id}
        inputMode="numeric"
        data-tabular
        className={clsx("w-10 bg-transparent text-center font-semibold outline-none", size === "sm" ? "text-sm" : "text-base")}
        value={value}
        disabled={disabled}
        onChange={(e) => {
          const n = Number(e.target.value.replace(/\D/g, ""));
          if (Number.isFinite(n) && n > 0) onChange(clamp(n));
        }}
        onFocus={(e) => e.currentTarget.select()}
      />
      <button
        type="button"
        aria-label={`Increase ${label.toLowerCase()}`}
        className="grid h-full w-9 place-items-center rounded-r-[12px] text-[color:var(--color-ink)] transition hover:bg-black/5 disabled:opacity-30"
        onClick={() => onChange(clamp(value + 1))}
        disabled={disabled || value >= max}
      >
        <Plus size={15} />
      </button>
    </div>
  );
}

function useDialogBehaviour(open: boolean, onClose: () => void) {
  const panelRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const prevFocus = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "Tab" && panelRef.current) {
        const f = panelRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])',
        );
        if (!f.length) return;
        const first = f[0];
        const last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    const t = setTimeout(() => {
      const target = panelRef.current?.querySelector<HTMLElement>("[data-autofocus]") ?? panelRef.current;
      target?.focus();
    }, 60);
    return () => {
      clearTimeout(t);
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
      prevFocus?.focus?.();
    };
  }, [open, onClose]);
  return panelRef;
}

export function Sheet({
  open,
  onClose,
  title,
  side = "right",
  children,
  footer,
  width = "max-w-md",
  testId,
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  side?: "right" | "left";
  children: ReactNode;
  footer?: ReactNode;
  width?: string;
  testId?: string;
}) {
  const panelRef = useDialogBehaviour(open, onClose);
  const titleId = useId();
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[60]" data-testid={testId}>
          <motion.div
            className="absolute inset-0 bg-[color:var(--color-ink)]/25"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
          />
          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            tabIndex={-1}
            className={clsx(
              "glass-strong absolute top-0 flex h-full w-full flex-col outline-none",
              width,
              side === "right" ? "right-0 rounded-l-[22px]" : "left-0 rounded-r-[22px]",
            )}
            initial={{ x: side === "right" ? "100%" : "-100%" }}
            animate={{ x: 0 }}
            exit={{ x: side === "right" ? "100%" : "-100%" }}
            transition={{ type: "spring", stiffness: 380, damping: 38 }}
          >
            <div className="flex items-center justify-between gap-4 border-b border-[color:var(--color-ink)]/10 px-5 py-4">
              <h2 id={titleId} className="text-xl">
                {title}
              </h2>
              <button type="button" onClick={onClose} className="grid h-9 w-9 place-items-center rounded-full hover:bg-black/5" aria-label="Close">
                <X size={18} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto overscroll-contain">{children}</div>
            {footer && <div className="border-t border-[color:var(--color-ink)]/10 p-5">{footer}</div>}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

export function Modal({
  open,
  onClose,
  label,
  children,
  className,
  testId,
}: {
  open: boolean;
  onClose: () => void;
  label: string;
  children: ReactNode;
  className?: string;
  testId?: string;
}) {
  const panelRef = useDialogBehaviour(open, onClose);
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[70] flex items-start justify-center overflow-y-auto p-3 pt-[6vh] sm:p-6 sm:pt-[8vh]" data-testid={testId}>
          <motion.div
            className="fixed inset-0 bg-[color:var(--color-ink)]/30"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-label={label}
            tabIndex={-1}
            className={clsx("glass-strong relative w-full rounded-[24px] shadow-[var(--shadow-lift)] outline-none", className)}
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 420, damping: 34 }}
          >
            <button type="button" onClick={onClose} className="absolute right-3 top-3 z-10 grid h-9 w-9 place-items-center rounded-full hover:bg-black/5" aria-label="Close">
              <X size={18} />
            </button>
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
