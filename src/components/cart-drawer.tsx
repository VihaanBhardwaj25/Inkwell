"use client";

import clsx from "clsx";
import { BadgePercent, Check, CircleAlert, ShoppingBag, Truck, Wallet, X } from "lucide-react";
import { AnimatePresence, motion, MotionConfig } from "motion/react";
import Link from "next/link";
import { useState, useSyncExternalStore, type ReactNode } from "react";
import { formatINR } from "@/lib/money";
import { BULK_MIN_QTY, BULK_RATE, FREE_SHIPPING_MIN, priceLine } from "@/lib/pricing";
import type { CartLine } from "@/lib/types";
import { NameLabelEditor } from "./name-label";
import { ProductImage } from "./product-image";
import { useCart } from "./providers";
import { QuantityStepper, Sheet } from "./ui";

const EASE = [0.22, 1, 0.36, 1] as const;
const COLLAPSE = {
  initial: { opacity: 0, height: 0 },
  animate: { opacity: 1, height: "auto" },
  exit: { opacity: 0, height: 0 },
  transition: { duration: 0.4, ease: EASE },
} as const;

/** Extends each stepper button's hit area to 44px without changing how it looks. */
const STEPPER_HIT = "[&_button]:relative [&_button]:after:absolute [&_button]:after:-inset-1 [&_button]:after:rounded-full";

export function CartDrawer() {
  const { isOpen, close, cart, totals, count, notice, dismissNotice, user } = useCart();
  const empty = cart.lines.length === 0;
  return (
    <MotionConfig reducedMotion="user">
      <Sheet
        open={isOpen}
        onClose={close}
        title={
          <span className="flex items-baseline gap-2.5">
            Cart
            {!empty && (
              <span className="text-[15px] font-normal tracking-[-0.01em] text-ink-3" data-tabular>
                {count} item{count === 1 ? "" : "s"}
              </span>
            )}
          </span>
        }
        testId="cart-drawer"
        footer={
          empty ? undefined : (
            <div className="pb-[env(safe-area-inset-bottom)]">
              <div className="flex items-baseline justify-between gap-4" data-tabular>
                <span className="text-[17px] font-semibold tracking-[-0.02em]">Total</span>
                <span className="text-[21px] font-semibold tracking-[-0.025em]">{formatINR(totals.total)}</span>
              </div>
              <p className="t-small mt-0.5 text-ink-2" data-tabular>
                {totals.bulkDiscount > 0 ? (
                  <>
                    Includes <span className="font-medium text-success">{formatINR(totals.bulkDiscount)} bulk savings</span>
                  </>
                ) : (
                  "Including GST"
                )}
                {" · "}
                {totals.shippingFee ? `${formatINR(totals.shippingFee)} delivery` : "Free delivery"}
              </p>
              <div className="mt-4 grid grid-cols-[1fr_1.4fr] gap-2.5">
                <Link href="/cart" className="btn btn-secondary min-h-[50px]" onClick={close}>
                  View cart
                </Link>
                <Link href="/checkout" className="btn btn-primary min-h-[50px]" onClick={close} data-testid="drawer-checkout">
                  Check out
                </Link>
              </div>
            </div>
          )
        }
      >
        <div className="px-5 pb-6 sm:px-6">
          <AnimatePresence initial={false}>
            {notice && (
              <motion.div
                key="notice"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.4, ease: EASE }}
                className="overflow-hidden"
              >
                <CartNotice title={notice.title} lines={notice.lines} onDismiss={dismissNotice} />
              </motion.div>
            )}
          </AnimatePresence>

          {empty ? (
            <EmptyCart signedIn={Boolean(user)} onNavigate={close} />
          ) : (
            <>
              <ul data-testid="drawer-lines">
                <AnimatePresence initial={false}>
                  {cart.lines.map((l) => (
                    <CartLineRow key={l.productId} line={l} compact />
                  ))}
                </AnimatePresence>
              </ul>
              <div className="mt-2 space-y-3">
                <SavingsMeter />
                <NameLabelEditor variant="drawer" />
              </div>
              <TotalsRows className="mt-6 px-1" hideTotal />
            </>
          )}
        </div>
      </Sheet>
    </MotionConfig>
  );
}

function CartNotice({ title, lines, onDismiss }: { title: string; lines: string[]; onDismiss: () => void }) {
  return (
    <div role="status" className="mb-4 flex gap-3 rounded-[18px] bg-warning/[0.06] p-4 pr-2" data-testid="cart-notice">
      <CircleAlert size={18} strokeWidth={2.2} className="mt-[1px] shrink-0 text-warning" aria-hidden />
      <div className="min-w-0 flex-1">
        <p className="text-[15px] font-semibold tracking-[-0.012em]">{title}</p>
        <ul className="t-small mt-1 space-y-0.5 text-ink-2">
          {lines.map((l) => (
            <li key={l}>{l}</li>
          ))}
        </ul>
      </div>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss"
        className="-my-2 grid h-11 w-11 shrink-0 place-items-center self-start rounded-full text-ink-3 transition hover:bg-black/[0.05] hover:text-ink"
      >
        <X size={16} strokeWidth={2.2} />
      </button>
    </div>
  );
}

function EmptyCart({ signedIn, onNavigate }: { signedIn: boolean; onNavigate: () => void }) {
  return (
    <div className="flex flex-col items-center px-2 pb-6 pt-14 text-center">
      <span className="grid h-[72px] w-[72px] place-items-center rounded-full bg-tile">
        <ShoppingBag size={28} strokeWidth={1.6} className="text-ink-2" />
      </span>
      <p className="mt-5 text-[24px] font-semibold tracking-[-0.025em]">Your cart is empty.</p>
      <p className="mx-auto mt-2 max-w-[300px] text-[15px] text-ink-2">
        {signedIn
          ? "Start with a ready-made class list, or let the AI Kit Builder put one together."
          : "Sign in to see the cart saved to your account."}
      </p>
      <div className="mt-7 flex w-full max-w-[320px] flex-col gap-2.5">
        {signedIn ? (
          <>
            <Link href="/shop" onClick={onNavigate} className="btn btn-primary min-h-[50px]">
              Shop all
            </Link>
            <Link href="/class-lists" onClick={onNavigate} className="btn btn-secondary min-h-[50px]">
              Browse class lists
            </Link>
          </>
        ) : (
          <Link href="/login?redirect=%2Fcart" onClick={onNavigate} className="btn btn-primary min-h-[50px]">
            Sign in
          </Link>
        )}
      </div>
    </div>
  );
}

export function CartLineRow({ line, compact }: { line: CartLine; compact?: boolean }) {
  const { setQuantity, remove, pendingIds } = useCart();
  const p = priceLine(line.unitPrice, line.quantity);
  const pending = pendingIds.has(line.productId);
  const max = Math.min(99, Math.max(line.stock, line.quantity));
  const showNudge = !p.bulkApplied && p.unitsToBulk <= 5 && line.stock >= BULK_MIN_QTY;
  const href = `/products/${line.slug}`;

  return (
    <motion.li
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: "auto" }}
      exit={{ opacity: 0, height: 0, transition: { duration: 0.32, ease: EASE } }}
      transition={{ duration: 0.5, ease: EASE }}
      className="overflow-hidden"
      data-testid="cart-line"
      data-product-id={line.productId}
    >
      <div
        className={clsx(
          "flex border-b border-hair transition-opacity duration-300",
          compact ? "gap-4 py-5" : "gap-4 py-7 sm:gap-7 sm:py-9",
          pending && "opacity-60",
        )}
      >
        <Link
          href={href}
          className={clsx(
            "relative shrink-0 overflow-hidden bg-tile",
            compact ? "h-[88px] w-[88px] rounded-[16px]" : "h-[104px] w-[104px] rounded-[20px] sm:h-[168px] sm:w-[168px] sm:rounded-[24px]",
          )}
          tabIndex={-1}
          aria-hidden
        >
          <ProductImage src={line.imageUrl} alt="" sizes={compact ? "88px" : "(min-width: 640px) 168px, 104px"} />
        </Link>

        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className={clsx("text-ink-2", compact ? "text-[13px]" : "t-small")}>{line.brand}</p>
              <Link
                href={href}
                className={clsx(
                  "mt-0.5 line-clamp-2 font-semibold tracking-[-0.018em] hover:underline hover:underline-offset-2",
                  compact ? "text-[15px] leading-[1.3]" : "text-[17px] leading-[1.3] sm:text-[21px] sm:leading-[1.25] sm:tracking-[-0.022em]",
                )}
              >
                {line.name}
              </Link>
              {!compact && (
                <p className="t-small mt-1 text-ink-3" data-tabular>
                  {formatINR(line.unitPrice)} each
                </p>
              )}
            </div>
            <div className="shrink-0 text-right" data-tabular>
              <AnimatePresence initial={false}>
                {p.bulkApplied && (
                  <motion.span
                    key="orig"
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.3, ease: EASE }}
                    className={clsx("block text-ink-3 line-through decoration-ink-3/70", compact ? "text-[13px]" : "t-small")}
                    data-testid="line-original"
                  >
                    {formatINR(p.gross)}
                  </motion.span>
                )}
              </AnimatePresence>
              <span
                className={clsx("block font-semibold tracking-[-0.02em]", compact ? "text-[15px]" : "text-[17px] sm:text-[21px]")}
                data-testid="line-total"
              >
                {formatINR(p.total)}
              </span>
            </div>
          </div>

          <div className={clsx("flex items-center justify-between gap-3", compact ? "mt-3" : "mt-4 sm:mt-auto sm:pt-5")}>
            <div className={STEPPER_HIT}>
              <QuantityStepper
                size={compact ? "sm" : "md"}
                value={line.quantity}
                max={max}
                onChange={(v) => setQuantity(line.productId, v)}
                label={`Quantity of ${line.name}`}
              />
            </div>
            <button
              type="button"
              onClick={() => remove(line.productId)}
              className="relative text-[14px] text-link transition-colors after:absolute after:-inset-x-2.5 after:-inset-y-3.5 after:content-[''] hover:underline hover:underline-offset-2"
              aria-label={`Remove ${line.name}`}
            >
              Remove
            </button>
          </div>

          <AnimatePresence initial={false}>
            {p.bulkApplied ? (
              <motion.div key="bulk" {...COLLAPSE} className="overflow-hidden">
                <p className="t-small flex items-center gap-1.5 pt-3.5 font-medium text-success" data-testid="bulk-applied" data-tabular>
                  <BadgePercent size={16} strokeWidth={2} aria-hidden />
                  {Math.round(BULK_RATE * 100)}% bulk savings −{formatINR(p.discount)}
                </p>
              </motion.div>
            ) : showNudge ? (
              <motion.div key="nudge" {...COLLAPSE} className="overflow-hidden">
                <div className="pt-3.5" data-testid="bulk-nudge">
                  <p className="t-small text-ink-2" data-tabular>
                    Add {p.unitsToBulk} more to save <span className="font-medium text-success">{formatINR(p.potentialSaving)}</span>
                  </p>
                  <Meter value={line.quantity / BULK_MIN_QTY} tone="success" className="mt-2 max-w-[240px]" />
                </div>
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>
      </div>
    </motion.li>
  );
}

/** A thin, fluid progress bar. */
function Meter({ value, tone = "accent", className, track = "bg-black/[0.07]" }: { value: number; tone?: "accent" | "success" | "warning" | "ink"; className?: string; track?: string }) {
  const v = Math.max(0, Math.min(1, value));
  return (
    <div className={clsx("h-[4px] overflow-hidden rounded-full", track, className)} role="presentation">
      <div
        className={clsx(
          "h-full w-full origin-left rounded-full transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]",
          tone === "accent" && "bg-accent",
          tone === "success" && "bg-success",
          tone === "warning" && "bg-warning",
          tone === "ink" && "bg-ink",
        )}
        style={{ transform: `scaleX(${v})` }}
      />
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

function MeterRow({ icon, title, value, children }: { icon: ReactNode; title: ReactNode; value?: ReactNode; children?: ReactNode }) {
  return (
    <div className="flex gap-3 py-3 first:pt-0 last:pb-0">
      <span aria-hidden className="mt-[1px] grid h-7 w-7 shrink-0 place-items-center rounded-full bg-paper text-ink-2 shadow-[0_0_0_0.5px_rgb(0_0_0/0.06)]">
        {icon}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex min-h-7 items-center justify-between gap-3">
          <span className="text-[14px] font-medium tracking-[-0.01em]">{title}</span>
          {value}
        </div>
        {children}
      </div>
    </div>
  );
}

/** Bonus: running bulk savings, an optional budget and free-delivery progress, saved per browser. */
export function SavingsMeter({ className }: { className?: string }) {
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

  const over = budget !== null && totals.total > budget;
  const shipRatio = Math.min(1, totals.merchandiseTotal / FREE_SHIPPING_MIN);
  const freeShip = totals.amountToFreeShipping <= 0;

  return (
    <section className={clsx("rounded-[20px] bg-tile p-4", className)} data-testid="savings-meter" aria-label="Savings and budget">
      <div className="divide-y divide-black/[0.06]">
        <MeterRow
          icon={<BadgePercent size={15} strokeWidth={2} className={totals.bulkDiscount > 0 ? "text-success" : undefined} />}
          title="Bulk savings"
          value={
            totals.bulkDiscount > 0 ? (
              <span className="text-[14px] font-semibold text-success" data-tabular>
                {formatINR(totals.bulkDiscount)}
              </span>
            ) : (
              <span className="text-[13px] text-ink-3">10% off 10+ of an item</span>
            )
          }
        />

        <MeterRow
          icon={freeShip ? <Check size={15} strokeWidth={2.4} className="text-success" /> : <Truck size={15} strokeWidth={2} />}
          title="Free delivery"
          value={
            <span className={clsx("text-[13px]", freeShip ? "font-medium text-success" : "text-ink-2")} data-tabular>
              {freeShip ? "Unlocked" : `${formatINR(totals.amountToFreeShipping)} to go`}
            </span>
          }
        >
          {!freeShip && <Meter value={shipRatio} tone="ink" className="mt-1.5" />}
        </MeterRow>

        <MeterRow
          icon={<Wallet size={15} strokeWidth={2} className={over ? "text-warning" : undefined} />}
          title="Budget"
          value={
            editing ? null : (
              <button
                type="button"
                className="relative text-[13px] font-medium text-link after:absolute after:-inset-x-2 after:-inset-y-3 after:content-[''] hover:underline hover:underline-offset-2"
                onClick={() => {
                  setDraft(budget ? String(budget / 100) : "");
                  setEditing(true);
                }}
              >
                {budget ? "Edit" : "Set a budget"}
              </button>
            )
          }
        >
          {editing ? (
            <form
              className="mt-2 flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                saveBudget();
              }}
            >
              <span className="relative min-w-0 flex-1">
                <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[15px] text-ink-3">₹</span>
                <input
                  autoFocus
                  inputMode="decimal"
                  className="field !rounded-[12px] !py-2.5 !pl-8 text-[16px]"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="1,000"
                  aria-label="Budget in rupees"
                />
              </span>
              <button className="btn btn-dark btn-sm min-h-[44px]">Save</button>
              <button type="button" className="btn btn-sm min-h-[44px] !px-3 text-ink-2 hover:text-ink" onClick={() => setEditing(false)}>
                Cancel
              </button>
            </form>
          ) : budget ? (
            <>
              <p className="t-small mt-0.5 text-ink-2" data-tabular>
                {formatINR(totals.total)} of {formatINR(budget)}
                {over ? (
                  <span className="font-medium text-warning"> · {formatINR(totals.total - budget)} over</span>
                ) : (
                  <span> · {formatINR(budget - totals.total)} left</span>
                )}
              </p>
              <Meter value={totals.total / budget} tone={over ? "warning" : "accent"} className="mt-1.5" />
            </>
          ) : (
            <p className="text-[13px] leading-snug text-ink-3">Track your spend as you shop.</p>
          )}
        </MeterRow>
      </div>
    </section>
  );
}

export function TotalsRows({ className, size = "md", hideTotal }: { className?: string; size?: "md" | "lg"; hideTotal?: boolean }) {
  const { totals, cart } = useCart();
  const lg = size === "lg";
  const row = "flex justify-between gap-4";
  return (
    <dl className={clsx(lg ? "text-[17px]" : "text-[15px]", className)} data-tabular data-testid="cart-totals">
      <div className={row}>
        <dt className="text-ink-2">
          Subtotal · {totals.itemCount} item{totals.itemCount === 1 ? "" : "s"}
        </dt>
        <dd>{formatINR(totals.itemsSubtotal)}</dd>
      </div>
      <AnimatePresence initial={false}>
        {totals.bulkDiscount > 0 && (
          <motion.div key="bulk" {...COLLAPSE} className="overflow-hidden">
            <div className={clsx(row, "pt-2.5 text-success")}>
              <dt>Bulk savings (10+ of an item)</dt>
              <dd data-testid="totals-bulk">−{formatINR(totals.bulkDiscount)}</dd>
            </div>
          </motion.div>
        )}
        {totals.labelFee > 0 && (
          <motion.div key="label" {...COLLAPSE} className="overflow-hidden">
            <div className={clsx(row, "pt-2.5")}>
              <dt className="min-w-0 truncate text-ink-2">
                Name labels <span className="text-ink-3">“{cart.labelName}”</span>
              </dt>
              <dd data-testid="totals-label">{formatINR(totals.labelFee)}</dd>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <div className={clsx(row, "pt-2.5")}>
        <dt className="text-ink-2">Delivery</dt>
        <dd className={clsx(!totals.shippingFee && "text-success")}>{totals.shippingFee ? formatINR(totals.shippingFee) : "Free"}</dd>
      </div>
      {!hideTotal && (
        <div
          className={clsx(
            row,
            "mt-4 items-baseline border-t border-hair pt-4 font-semibold",
            lg ? "text-[21px] tracking-[-0.022em]" : "text-[17px] tracking-[-0.018em]",
          )}
        >
          <dt>Total</dt>
          <dd data-testid="totals-total">{formatINR(totals.total)}</dd>
        </div>
      )}
    </dl>
  );
}
