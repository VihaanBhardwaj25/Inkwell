"use client";

import clsx from "clsx";
import { ArrowUp, Check, PackageCheck, RotateCcw, ScanSearch, ShoppingBag, Wallet } from "lucide-react";
import { AnimatePresence, MotionConfig, motion, type Variants } from "motion/react";
import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { buildKitAction } from "@/app/actions/kit";
import type { Kit } from "@/lib/kit-builder";
import { formatINR } from "@/lib/money";
import { AI_TEXT_ON_DARK, AiAurora, AiOrb, AiSparkle } from "./kit-ai-mark";
import { ProductImage } from "./product-image";
import { useCart, useKitModal } from "./providers";
import { Modal } from "./ui";

export const KIT_EXAMPLES = [
  "Watercolour beginner kit under Rs 1,000",
  "Class 10 board exam essentials under Rs 600",
  "College sketching starter under ₹2,500",
  "Bullet journal set under ₹1,200",
  "Class 3 art period kit under ₹500",
];

const THINKING = ["Reading today's shelves…", "Checking stock levels…", "Weighing what fits your budget…", "Writing down why each item made the cut…"];

const EASE = [0.22, 1, 0.36, 1] as const;

const resultIn: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.09, delayChildren: 0.05 } },
};
const blockIn: Variants = {
  hidden: { opacity: 0, y: 14, filter: "blur(6px)" },
  show: { opacity: 1, y: 0, filter: "blur(0px)", transition: { duration: 0.7, ease: EASE } },
};
const listIn: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.075, delayChildren: 0.1 } },
};
const rowIn: Variants = {
  hidden: { opacity: 0, y: 16, filter: "blur(8px)" },
  show: { opacity: 1, y: 0, filter: "blur(0px)", transition: { duration: 0.65, ease: EASE } },
};

/** Words fade in one after another, like a model streaming its answer. */
function StreamText({ text }: { text: string }) {
  const parts = text.split(/(\s+)/);
  return (
    <>
      {parts.map((w, i) =>
        /^\s+$/.test(w) ? (
          w
        ) : (
          <motion.span key={i} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4, delay: 0.25 + i * 0.018 }}>
            {w}
          </motion.span>
        ),
      )}
    </>
  );
}

function ShimmerText({ children }: { children: string }) {
  return (
    <span
      className="animate-shimmer bg-clip-text text-transparent [-webkit-background-clip:text]"
      style={{
        backgroundImage:
          "linear-gradient(90deg, rgb(255 255 255 / 0.55) 0px, rgb(255 255 255 / 0.55) 150px, #5ac8fa 200px, #a78bfa 240px, #ff7eb6 280px, #ffb340 310px, rgb(255 255 255 / 0.55) 360px, rgb(255 255 255 / 0.55) 480px)",
        backgroundSize: "480px 100%",
        animationDuration: "2.4s",
      }}
    >
      {children}
    </span>
  );
}

function SourceBadge({ kit }: { kit: Kit }) {
  const ai = kit.source === "ai";
  return (
    <span
      className={clsx(
        "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-medium",
        ai ? "bg-white/[0.08] ring-1 ring-inset ring-white/[0.12]" : "bg-white/[0.06] text-white/65",
      )}
      title={kit.model ?? undefined}
      data-testid="kit-source"
    >
      {ai ? <AiSparkle size={15} /> : <ScanSearch size={14} strokeWidth={2} aria-hidden />}
      {ai ? <span className={AI_TEXT_ON_DARK}>Curated by AI</span> : "Matched by keywords (AI offline)"}
    </span>
  );
}

const darkSkeleton =
  "animate-shimmer rounded-[10px] bg-[linear-gradient(90deg,rgb(255_255_255/0.05)_0px,rgb(255_255_255/0.11)_120px,rgb(255_255_255/0.05)_240px)] bg-[length:960px_100%]";

export function KitBuilder({ initial = "", onAdded, variant = "modal" }: { initial?: string; onAdded?: () => void; variant?: "modal" | "page" }) {
  const [query, setQuery] = useState(initial);
  const [kit, setKit] = useState<Kit | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);
  const [tick, setTick] = useState(0);
  const [focused, setFocused] = useState(false);
  const { addKit } = useCart();
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const [summaryEl, setSummaryEl] = useState<HTMLDivElement | null>(null);
  const [summaryInView, setSummaryInView] = useState(true);
  const page = variant === "page";

  // Watch the full summary card so the compact phone bar only shows while it is out of view.
  useEffect(() => {
    if (!summaryEl) return;
    const io = new IntersectionObserver(([e]) => setSummaryInView(e.isIntersecting || e.boundingClientRect.top < 0), { rootMargin: "0px 0px -16px 0px" });
    io.observe(summaryEl);
    return () => io.disconnect();
  }, [summaryEl]);

  useEffect(() => {
    if (!pending) return;
    const t = setInterval(() => setTick((x) => x + 1), 1600);
    return () => clearInterval(t);
  }, [pending]);

  const run = (text: string) => {
    const q = text.trim();
    if (!q) {
      inputRef.current?.focus();
      return;
    }
    setQuery(q);
    setError(null);
    setAdded(false);
    setTick(0);
    start(async () => {
      const res = await buildKitAction(q);
      if (res.ok) setKit(res.data.kit);
      else {
        setKit(null);
        setError(res.error);
      }
    });
  };

  useEffect(() => {
    if (!initial) return;
    const t = setTimeout(() => run(initial), 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const addAll = async () => {
    if (!kit) return;
    setAdding(true);
    const ok = await addKit(kit.items.map((i) => ({ productId: i.productId, quantity: i.quantity })));
    setAdding(false);
    if (ok) {
      setAdded(true);
      onAdded?.();
    }
  };

  const startOver = () => {
    setKit(null);
    setQuery("");
    setError(null);
    setAdded(false);
    inputRef.current?.focus();
  };

  const phase = pending ? "thinking" : kit ? "result" : "idle";
  const budget = kit?.budget ?? null;
  const count = kit?.items.length ?? 0;
  const addLabel = added ? "Added to cart" : adding ? "Adding…" : `Add all ${count} items to cart`;

  return (
    <MotionConfig reducedMotion="user">
      <div className={clsx("relative text-white", !page && "overflow-clip rounded-[28px] px-5 pb-6 pt-6 sm:px-9 sm:pb-9 sm:pt-8")} data-testid="kit-builder">
        {!page && (
          <AiAurora className="inset-x-0 -top-44 h-64" intensity={0.75} />
        )}

        {/* Header */}
        {page ? (
          <div className="relative text-center">
            <p className="inline-flex items-center gap-2 text-[17px] font-semibold tracking-[-0.02em]">
              <AiSparkle size={20} />
              <span className={AI_TEXT_ON_DARK}>Kit Builder</span>
            </p>
            <h1 className="t-display mt-4 text-white">
              Describe it.
              <br />
              We&apos;ll build the kit.
            </h1>
            <p className="t-lead mx-auto mt-4 max-w-[34rem] !text-white/60">
              Say who it&apos;s for and what you want to spend. We pick in-stock InkWell items and explain every choice.
            </p>
          </div>
        ) : (
          <div className="relative pr-12">
            <div className="flex items-center gap-3">
              <AiOrb size={34} />
              <div className="leading-tight">
                <h2 className="text-[17px] font-semibold tracking-[-0.02em]">Kit Builder</h2>
                <p className="text-[13px] text-white/50">In-stock picks, each one explained</p>
              </div>
            </div>
            <AnimatePresence initial={false}>
              {phase === "idle" && (
                <motion.div
                  key="greeting"
                  className="overflow-hidden"
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.5, ease: EASE }}
                >
                  <p className="pt-7 text-[28px] font-semibold leading-[1.1] tracking-[-0.03em] sm:text-[34px]">
                    What are you <span className={AI_TEXT_ON_DARK}>shopping for?</span>
                  </p>
                  <p className="mt-2 max-w-[36rem] text-[15px] leading-[1.45] text-white/55 sm:text-[17px]">
                    Describe who it&apos;s for and your budget. We&apos;ll pick in-stock items and explain each one.
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}

        {/* Prompt */}
        <div className={clsx("relative", page ? "mx-auto mt-10 max-w-[720px] sm:mt-12" : "mt-6")}>
          <motion.div
            aria-hidden
            className="ai-gradient pointer-events-none absolute -inset-1.5 rounded-[32px] blur-2xl animate-ai-spin"
            initial={false}
            animate={{ opacity: pending ? 0.75 : focused ? 0.4 : 0.2, scale: pending ? 1.02 : 1 }}
            transition={{ duration: 0.8, ease: EASE }}
          />
          <form
            className="ai-ring relative rounded-[26px]"
            onSubmit={(e) => {
              e.preventDefault();
              run(query);
            }}
          >
            <div className="relative rounded-[inherit] bg-[#111113]">
              <label htmlFor="kit-query" className="sr-only">
                What do you need?
              </label>
              <textarea
                id="kit-query"
                ref={inputRef}
                data-autofocus
                rows={2}
                value={query}
                onChange={(e) => setQuery(e.target.value.slice(0, 300))}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                    e.preventDefault();
                    run(query);
                  }
                }}
                placeholder="e.g. Watercolour beginner kit under ₹1,000"
                className="block w-full resize-none bg-transparent py-4 pl-5 pr-16 text-[17px] leading-[1.45] text-white caret-[#a78bfa] outline-none placeholder:text-white/35 sm:px-6 sm:pb-[60px] sm:pt-5 sm:text-[20px]"
                data-testid="kit-input"
              />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-end gap-3 pb-2.5 pl-5 pr-2.5 sm:justify-between sm:pl-6">
                <span className="hidden text-[12px] text-white/35 sm:inline">Return to build · Shift + Return for a new line</span>
                <button
                  type="submit"
                  disabled={pending}
                  aria-label="Build my kit"
                  className={clsx(
                    "pointer-events-auto grid h-11 w-11 shrink-0 place-items-center rounded-full transition duration-300 active:scale-95",
                    query.trim() && !pending ? "bg-white text-black hover:bg-white/90" : "bg-white/[0.12] text-white/70",
                    pending && "cursor-wait",
                  )}
                  data-testid="kit-submit"
                >
                  {pending ? (
                    <span className="h-[18px] w-[18px] animate-spin rounded-full border-2 border-white/25 border-t-white" />
                  ) : (
                    <ArrowUp size={20} strokeWidth={2.4} />
                  )}
                </button>
              </div>
            </div>
          </form>
        </div>

        <div className={clsx("relative", page && "mx-auto max-w-[720px]")}>
          {error && (
            <motion.p
              role="alert"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-4 rounded-[14px] bg-[#ff453a]/[0.12] px-4 py-3 text-[15px] text-[#ff8a80] ring-1 ring-inset ring-[#ff453a]/25"
            >
              {error}
            </motion.p>
          )}

          <AnimatePresence mode="wait" initial={false}>
            {phase === "idle" && (
              <motion.div key="idle" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6, transition: { duration: 0.2 } }} transition={{ duration: 0.5, ease: EASE }}>
                <p className={clsx("mt-7 text-[13px] font-medium text-white/45", page && "text-center")}>Try one of these</p>
                <div className={clsx("no-scrollbar -mx-5 mt-3 flex gap-2 overflow-x-auto px-5 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0", page && "sm:justify-center")}>
                  {KIT_EXAMPLES.map((ex, i) => (
                    <motion.button
                      key={ex}
                      type="button"
                      onClick={() => run(ex)}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.5, ease: EASE, delay: 0.05 + i * 0.05 }}
                      className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full bg-white/[0.07] px-4 text-[15px] text-white/85 ring-1 ring-inset ring-white/[0.08] transition-colors duration-200 hover:bg-white/[0.13] hover:text-white"
                    >
                      <AiSparkle size={13} mono className="text-white/45" />
                      {ex}
                    </motion.button>
                  ))}
                </div>
                {!page && (
                <ul className="mt-8 grid grid-cols-3 gap-2 border-t border-white/[0.08] pt-6 text-[12px] leading-snug text-white/50 sm:text-[13px]">
                  <li className="flex flex-col gap-2 sm:flex-row sm:items-center">
                    <PackageCheck size={18} strokeWidth={1.8} className="text-white/70" aria-hidden />
                    Only in-stock items
                  </li>
                  <li className="flex flex-col gap-2 sm:flex-row sm:items-center">
                    <Wallet size={18} strokeWidth={1.8} className="text-white/70" aria-hidden />
                    Fits your budget
                  </li>
                  <li className="flex flex-col gap-2 sm:flex-row sm:items-center">
                    <AiSparkle size={18} mono className="text-white/70" />
                    Every pick explained
                  </li>
                </ul>
                )}
              </motion.div>
            )}

            {phase === "thinking" && (
              <motion.div key="thinking" className="mt-8" aria-live="polite" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.25 } }}>
                <div className="flex h-8 items-center gap-3">
                  <AiOrb size={26} />
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.p
                      key={tick % THINKING.length}
                      className="text-[17px] font-medium tracking-[-0.015em]"
                      initial={{ opacity: 0, y: 8, filter: "blur(6px)" }}
                      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                      exit={{ opacity: 0, y: -8, filter: "blur(6px)" }}
                      transition={{ duration: 0.45, ease: EASE }}
                    >
                      <ShimmerText>{THINKING[tick % THINKING.length]}</ShimmerText>
                    </motion.p>
                  </AnimatePresence>
                </div>
                <div className="mt-5 overflow-hidden rounded-[22px] bg-white/[0.04] ring-1 ring-inset ring-white/[0.06]">
                  {[0, 1, 2, 3].map((i) => (
                    <motion.div
                      key={i}
                      className="flex items-center gap-4 border-b border-white/[0.06] p-4 last:border-0"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: 0.15 * i, duration: 0.5 }}
                    >
                      <div className={clsx(darkSkeleton, "h-[72px] w-[72px] shrink-0 !rounded-[14px]")} />
                      <div className="flex-1 space-y-2.5">
                        <div className={clsx(darkSkeleton, "h-3 w-1/4")} />
                        <div className={clsx(darkSkeleton, "h-3.5 w-3/5")} />
                        <div className={clsx(darkSkeleton, "h-3 w-11/12")} />
                      </div>
                      <div className={clsx(darkSkeleton, "hidden h-4 w-14 sm:block")} />
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            )}

            {phase === "result" && kit && (
              <motion.div key="result" className="mt-9" data-testid="kit-result" variants={resultIn} initial="hidden" animate="show" exit={{ opacity: 0, transition: { duration: 0.2 } }}>
                <motion.div variants={blockIn}>
                  <SourceBadge kit={kit} />
                  <h3 className="mt-4 text-[26px] font-semibold leading-[1.12] tracking-[-0.028em] sm:text-[32px]" data-testid="kit-title">
                    {kit.title}
                  </h3>
                  {kit.summary && (
                    <p className="mt-2 text-[15px] leading-[1.5] text-white/60 sm:text-[17px]">
                      <StreamText text={kit.summary} />
                    </p>
                  )}
                </motion.div>

                {count === 0 ? (
                  <motion.p variants={blockIn} className="mt-6 rounded-[18px] bg-white/[0.05] p-5 text-[15px] text-white/65">
                    Nothing in stock fits that request. Try a higher budget or a broader description.
                  </motion.p>
                ) : (
                  <motion.ul variants={listIn} className="mt-6 overflow-hidden rounded-[22px] bg-white/[0.045] ring-1 ring-inset ring-white/[0.07]" data-testid="kit-items">
                    {kit.items.map((item) => (
                      <motion.li key={item.productId} variants={rowIn} className="group flex gap-3.5 border-b border-white/[0.07] p-3.5 last:border-0 sm:gap-4 sm:p-4" data-testid="kit-item">
                        <Link
                          href={`/products/${item.slug}`}
                          className="relative h-[68px] w-[68px] shrink-0 overflow-hidden rounded-[14px] bg-tile sm:h-[76px] sm:w-[76px]"
                          aria-label={`${item.brand} ${item.name}`}
                        >
                          <ProductImage src={item.imageUrl} alt="" sizes="80px" className="mix-blend-multiply transition-transform duration-500 group-hover:scale-[1.06]" />
                        </Link>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <p className="text-[12px] leading-tight text-white/45">{item.brand}</p>
                              <Link href={`/products/${item.slug}`} className="mt-0.5 line-clamp-2 text-[15px] font-semibold leading-snug tracking-[-0.012em] text-white hover:underline sm:text-[16px]">
                                {item.name}
                              </Link>
                            </div>
                            <div className="shrink-0 text-right" data-tabular>
                              <p className="text-[15px] font-semibold sm:text-[16px]">{formatINR(item.unitPrice * item.quantity)}</p>
                              <p className="text-[12px] text-white/45">
                                {item.quantity} × {formatINR(item.unitPrice)}
                              </p>
                            </div>
                          </div>
                          {item.reason && <p className="mt-1.5 text-[13px] leading-[1.45] text-white/60 sm:text-[14px]">{item.reason}</p>}
                        </div>
                      </motion.li>
                    ))}
                  </motion.ul>
                )}

                {count > 0 && (
                  <motion.div ref={setSummaryEl} variants={blockIn} className="mt-3 rounded-[22px] bg-white/[0.07] p-5 ring-1 ring-inset ring-white/[0.08] sm:p-6">
                    <div className="flex items-end justify-between gap-4" data-tabular>
                      <div>
                        <p className="text-[13px] text-white/55">
                          Kit total · {count} item{count === 1 ? "" : "s"}
                        </p>
                        <p className="mt-0.5 text-[30px] font-semibold leading-none tracking-[-0.03em]" data-testid="kit-total">
                          {formatINR(kit.total)}
                        </p>
                      </div>
                      {budget && (
                        <div className="text-right">
                          <p className="text-[13px] text-white/55">Your budget</p>
                          <p className="mt-0.5 text-[17px] font-medium">{formatINR(budget)}</p>
                        </div>
                      )}
                    </div>
                    {budget ? (
                      <>
                        <div className="mt-4 h-[6px] overflow-hidden rounded-full bg-white/10" role="presentation">
                          <motion.div
                            className="h-full rounded-full bg-[linear-gradient(90deg,#0a84ff,#5e5ce6,#bf5af2,#ff375f)]"
                            initial={{ width: "0%" }}
                            animate={{ width: `${Math.min(100, (kit.total / budget) * 100)}%` }}
                            transition={{ delay: 0.5, duration: 1.2, ease: EASE }}
                          />
                        </div>
                        <p className="mt-2 text-[13px] text-white/60" data-tabular data-testid="kit-budget">
                          {formatINR(budget - kit.total)} under your {formatINR(budget)} budget
                        </p>
                      </>
                    ) : (
                      <p className="mt-2 text-[13px] text-white/50">No budget given, so we kept it sensible.</p>
                    )}
                    <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
                      <button type="button" onClick={addAll} disabled={adding || added} className="btn btn-primary btn-lg flex-1 disabled:!opacity-100" data-testid="kit-add-all">
                        {added ? <Check size={18} strokeWidth={2.4} /> : adding ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" /> : <ShoppingBag size={18} />}
                        {addLabel}
                      </button>
                      <button type="button" onClick={startOver} className="btn btn-lg bg-white/10 text-white hover:bg-white/[0.16]">
                        <RotateCcw size={16} /> Start over
                      </button>
                    </div>
                  </motion.div>
                )}
                <motion.p variants={blockIn} className="mt-4 text-[12px] leading-snug text-white/40">
                  Only in-stock items are suggested, at today&apos;s prices. Bulk discounts and labels apply in your cart.
                </motion.p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Compact action bar on phones while the full summary is scrolled out of view. */}
        {phase === "result" && count > 0 && (
          <div className="sticky bottom-0 z-10 h-0 sm:hidden">
            <AnimatePresence>
              {!summaryInView && (
                <motion.div
                  className="glass-dark absolute inset-x-0 flex items-center justify-between gap-3 rounded-full !bg-[rgb(36_36_38/0.92)] py-2 pl-5 pr-2 shadow-[0_12px_40px_-8px_rgb(0_0_0/0.6)] ring-1 ring-inset ring-white/10"
                  style={{ bottom: "calc(env(safe-area-inset-bottom) + 12px)" }}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 20 }}
                  transition={{ type: "spring", stiffness: 380, damping: 34 }}
                >
                  <div className="leading-tight" data-tabular>
                    <p className="text-[12px] text-white/55">{count} items</p>
                    <p className="text-[17px] font-semibold">{formatINR(kit?.total ?? 0)}</p>
                  </div>
                  <button type="button" onClick={addAll} disabled={adding || added} className="btn btn-primary min-h-11 !px-5 !text-[15px] disabled:!opacity-100">
                    {added ? <Check size={17} strokeWidth={2.4} /> : <ShoppingBag size={17} />}
                    {added ? "Added" : adding ? "Adding…" : "Add all"}
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
      </div>
    </MotionConfig>
  );
}

export function KitBuilderModal() {
  const { isOpen, closeKitBuilder, seed } = useKitModal();
  return (
    <Modal
      open={isOpen}
      onClose={closeKitBuilder}
      label="AI Kit Builder"
      dark
      className="max-w-[760px] !bg-[rgb(18_18_20/0.92)] ring-1 ring-inset ring-white/10 max-sm:min-h-[calc(95dvh_-_0.75rem)]"
      testId="kit-modal"
    >
      <KitBuilder key={seed + String(isOpen)} initial={seed} onAdded={closeKitBuilder} />
    </Modal>
  );
}
