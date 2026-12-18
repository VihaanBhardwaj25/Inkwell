"use client";

import clsx from "clsx";
import { Minus, Plus, Star, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useId, useRef, type ReactNode } from "react";
import { stockState } from "@/lib/catalog";

export function Stars({ value, size = 14, className }: { value: number; size?: number; className?: string }) {
  return (
    <span className={clsx("inline-flex items-center gap-[1px]", className)} aria-label={`${value.toFixed(1)} out of 5 stars`} role="img">
      {[1, 2, 3, 4, 5].map((i) => {
        const fill = Math.max(0, Math.min(1, value - (i - 1)));
        return (
          <span key={i} className="relative inline-block" style={{ width: size, height: size }}>
            <Star aria-hidden size={size} className="absolute inset-0 text-[#d6d5e3]" fill="currentColor" strokeWidth={0} />
            <span className="absolute inset-0 overflow-hidden" style={{ width: `${fill * 100}%` }}>
              <Star aria-hidden size={size} className="text-[#f5a300]" fill="currentColor" strokeWidth={0} />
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
        "inline-flex items-center gap-1.5 text-[14px] font-medium",
        s.tone === "ok" && "text-success",
        s.tone === "low" && "text-warning",
        s.tone === "out" && "text-danger",
        className,
      )}
      data-testid="stock-badge"
    >
      <span aria-hidden className={clsx("h-[7px] w-[7px] rounded-full bg-current", s.tone === "low" && "animate-pulse")} />
      {s.label}
    </span>
  );
}

export function Badge({ children, tone = "neutral", className }: { children: ReactNode; tone?: "neutral" | "new" | "success" | "accent" | "dark"; className?: string }) {
  return (
    <span
      className={clsx(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-[3px] text-[12px] font-semibold",
        tone === "neutral" && "bg-tile text-ink-2",
        tone === "new" && "text-warning",
        tone === "success" && "bg-success/10 text-success",
        tone === "accent" && "bg-accent/10 text-accent",
        tone === "dark" && "bg-ink/85 text-white backdrop-blur",
        className,
      )}
    >
      {children}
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
    <div className={clsx("inline-flex items-center rounded-full bg-tile", size === "sm" ? "h-9" : "h-12")}>
      <button
        type="button"
        aria-label={`Decrease ${label.toLowerCase()}`}
        className={clsx("grid h-full place-items-center rounded-full text-ink transition hover:bg-tile-2 disabled:opacity-30", size === "sm" ? "w-9" : "w-12")}
        onClick={() => onChange(clamp(value - 1))}
        disabled={disabled || value <= min}
      >
        <Minus size={size === "sm" ? 14 : 16} strokeWidth={2.2} />
      </button>
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <input
        id={id}
        inputMode="numeric"
        data-tabular
        className={clsx("bg-transparent text-center font-semibold outline-none", size === "sm" ? "w-8 text-[15px]" : "w-10 text-[17px]")}
        value={value}
        disabled={disabled}
        onChange={(e) => {
          // Only the leading whole number counts: "2.5" is 2 and "1e9" is 1, never 25 or 19; "-5" is ignored.
          const n = Number(/^\s*(\d+)/.exec(e.target.value)?.[1] ?? NaN);
          if (Number.isFinite(n) && n > 0) onChange(clamp(n));
        }}
        onFocus={(e) => e.currentTarget.select()}
      />
      <button
        type="button"
        aria-label={`Increase ${label.toLowerCase()}`}
        className={clsx("grid h-full place-items-center rounded-full text-ink transition hover:bg-tile-2 disabled:opacity-30", size === "sm" ? "w-9" : "w-12")}
        onClick={() => onChange(clamp(value + 1))}
        disabled={disabled || value >= max}
      >
        <Plus size={size === "sm" ? 14 : 16} strokeWidth={2.2} />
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
    }, 80);
    return () => {
      clearTimeout(t);
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
      prevFocus?.focus?.();
    };
  }, [open, onClose]);
  return panelRef;
}

/** Frosted side drawer. */
export function Sheet({
  open,
  onClose,
  title,
  side = "right",
  children,
  footer,
  width = "max-w-[440px]",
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
            className="absolute inset-0 bg-black/20 backdrop-blur-[2px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            onClick={onClose}
          />
          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            tabIndex={-1}
            className={clsx(
              "glass-strong absolute bottom-2 top-2 flex w-[calc(100%-16px)] flex-col overflow-hidden rounded-[28px] shadow-[0_24px_80px_-12px_rgb(0_0_0/0.3)] outline-none sm:bottom-3 sm:top-3",
              width,
              side === "right" ? "right-2 sm:right-3" : "left-2 sm:left-3",
            )}
            initial={{ x: side === "right" ? "108%" : "-108%" }}
            animate={{ x: 0 }}
            exit={{ x: side === "right" ? "108%" : "-108%" }}
            transition={{ type: "spring", stiffness: 380, damping: 38, mass: 0.9 }}
          >
            <div className="flex items-center justify-between gap-4 px-6 pb-3 pt-5">
              <h2 id={titleId} className="text-[24px] font-semibold tracking-[-0.025em]">
                {title}
              </h2>
              <button type="button" onClick={onClose} className="grid h-9 w-9 place-items-center rounded-full bg-black/[0.05] text-ink-2 transition hover:bg-black/[0.09] hover:text-ink" aria-label="Close">
                <X size={17} strokeWidth={2.2} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto overscroll-contain">{children}</div>
            {footer && <div className="border-t border-hair bg-white/60 p-5">{footer}</div>}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

/** Frosted centred dialog. */
export function Modal({
  open,
  onClose,
  label,
  children,
  className,
  testId,
  dark,
}: {
  open: boolean;
  onClose: () => void;
  label: string;
  children: ReactNode;
  className?: string;
  testId?: string;
  dark?: boolean;
}) {
  const panelRef = useDialogBehaviour(open, onClose);
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[70] flex items-start justify-center overflow-y-auto p-3 pt-[5vh] sm:p-6 sm:pt-[9vh]" data-testid={testId}>
          <motion.div
            className="fixed inset-0 bg-black/25 backdrop-blur-[3px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={onClose}
          />
          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-label={label}
            tabIndex={-1}
            className={clsx(
              "relative w-full rounded-[28px] shadow-[0_32px_100px_-16px_rgb(0_0_0/0.35)] outline-none",
              dark ? "glass-dark" : "glass-strong",
              className,
            )}
            initial={{ opacity: 0, y: 28, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 420, damping: 36 }}
          >
            <button
              type="button"
              onClick={onClose}
              className={clsx(
                "absolute right-4 top-4 z-10 grid h-9 w-9 place-items-center rounded-full transition",
                dark ? "bg-white/10 text-white/80 hover:bg-white/20" : "bg-black/[0.05] text-ink-2 hover:bg-black/[0.09] hover:text-ink",
              )}
              aria-label="Close"
            >
              <X size={17} strokeWidth={2.2} />
            </button>
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
