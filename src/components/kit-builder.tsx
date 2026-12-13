"use client";

import clsx from "clsx";
import { ArrowUp, Check, RotateCcw, ShoppingBag, Sparkles } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { buildKitAction } from "@/app/actions/kit";
import type { Kit } from "@/lib/kit-builder";
import { formatINR } from "@/lib/money";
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

export function KitBuilder({ initial = "", onAdded, variant = "modal" }: { initial?: string; onAdded?: () => void; variant?: "modal" | "page" }) {
  const [query, setQuery] = useState(initial);
  const [kit, setKit] = useState<Kit | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);
  const [tick, setTick] = useState(0);
  const { addKit } = useCart();
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!pending) return;
    const t = setInterval(() => setTick((x) => x + 1), 1400);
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

  const budget = kit?.budget ?? null;
  return (
    <div className={clsx(variant === "modal" ? "p-5 sm:p-7" : "")} data-testid="kit-builder">
      <div className="flex items-start gap-3 pr-8">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[color:var(--color-cobalt)] text-white">
          <Sparkles size={19} />
        </span>
        <div>
          <h2 className="text-[1.6rem] leading-tight">AI Kit Builder</h2>
          <p className="text-[0.9375rem] text-[color:var(--color-graphite)]">
            Describe who it&apos;s for and your budget. We&apos;ll pick in-stock InkWell items and explain each choice.
          </p>
        </div>
      </div>

      <form
        className="ruled relative mt-5 overflow-hidden rounded-[18px] shadow-[inset_0_0_0_1px_rgb(24_34_63/0.1)]"
        style={{ ["--rule-gap" as string]: "2.25rem", ["--margin-x" as string]: "2.75rem" }}
        onSubmit={(e) => {
          e.preventDefault();
          run(query);
        }}
      >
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
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              run(query);
            }
          }}
          placeholder="e.g. watercolour beginner kit under Rs 1,000"
          className="block w-full resize-none bg-transparent py-[0.45rem] pl-[3.4rem] pr-16 font-[family-name:var(--font-hand)] text-[1.35rem] leading-[2.25rem] text-[color:var(--color-cobalt)] outline-none placeholder:text-[color:var(--color-faint)]"
          data-testid="kit-input"
        />
        <button
          type="submit"
          disabled={pending}
          aria-label="Build my kit"
          className="absolute bottom-2.5 right-2.5 grid h-11 w-11 place-items-center rounded-full bg-[color:var(--color-cobalt)] text-white shadow-[0_6px_16px_-8px_rgb(35_64_176/0.9)] transition hover:bg-[color:var(--color-cobalt-deep)] disabled:opacity-60"
          data-testid="kit-submit"
        >
          <ArrowUp size={20} />
        </button>
      </form>

      {!kit && !pending && (
        <div className="mt-4 flex flex-wrap gap-2">
          {KIT_EXAMPLES.map((ex) => (
            <button key={ex} type="button" className="chip" onClick={() => run(ex)}>
              {ex}
            </button>
          ))}
        </div>
      )}

      {error && (
        <p role="alert" className="mt-4 rounded-[12px] bg-[color:var(--color-danger)]/8 p-3 text-sm text-[color:var(--color-danger)]">
          {error}
        </p>
      )}

      {pending && (
        <div className="mt-6" aria-live="polite">
          <p className="mb-4 flex items-center gap-2 text-sm font-medium text-[color:var(--color-cobalt)]">
            <span className="relative flex h-2.5 w-2.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[color:var(--color-cobalt)] opacity-50" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[color:var(--color-cobalt)]" />
            </span>
            {THINKING[tick % THINKING.length]}
          </p>
          <div className="space-y-3">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="flex items-center gap-3 rounded-[16px] bg-[color:var(--color-paper)]/70 p-3">
                <div className="skeleton h-16 w-16" />
                <div className="flex-1 space-y-2">
                  <div className="skeleton h-3.5 w-1/2" />
                  <div className="skeleton h-3 w-5/6" />
                </div>
                <div className="skeleton h-4 w-14" />
              </div>
            ))}
          </div>
        </div>
      )}

      {kit && !pending && (
        <div className="mt-6 animate-rise" data-testid="kit-result">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="text-2xl" data-testid="kit-title">
              {kit.title}
            </h3>
            <span
              className={clsx(
                "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold",
                kit.source === "ai" ? "bg-[color:var(--color-cobalt)]/10 text-[color:var(--color-cobalt)]" : "bg-[color:var(--color-ink)]/8 text-[color:var(--color-graphite)]",
              )}
              title={kit.model ?? undefined}
              data-testid="kit-source"
            >
              <Sparkles size={12} />
              {kit.source === "ai" ? "Curated by AI" : "Matched by keywords (AI offline)"}
            </span>
          </div>
          {kit.summary && <p className="mt-1.5 text-[color:var(--color-ink-soft)]">{kit.summary}</p>}

          {kit.items.length === 0 ? (
            <p className="mt-4 text-[color:var(--color-graphite)]">Nothing in stock fits that request. Try a higher budget or a broader description.</p>
          ) : (
            <ul className="mt-4 space-y-2.5" data-testid="kit-items">
              {kit.items.map((item) => (
                <li key={item.productId} className="flex gap-3 rounded-[16px] bg-[color:var(--color-paper)] p-3 shadow-[inset_0_0_0_1px_rgb(24_34_63/0.06)]" data-testid="kit-item">
                  <Link href={`/products/${item.slug}`} className="relative h-16 w-16 shrink-0 overflow-hidden rounded-[12px] bg-[color:var(--color-linen)]">
                    <ProductImage src={item.imageUrl} alt={item.name} sizes="64px" />
                  </Link>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-3">
                      <Link href={`/products/${item.slug}`} className="font-medium leading-snug hover:underline">
                        <span className="text-[color:var(--color-graphite)]">{item.brand}</span> {item.name}
                      </Link>
                      <span className="shrink-0 text-right font-semibold" data-tabular>
                        {item.quantity > 1 && <span className="mr-1 text-xs font-medium text-[color:var(--color-graphite)]">{item.quantity} ×</span>}
                        {formatINR(item.unitPrice * item.quantity)}
                      </span>
                    </div>
                    <p className="mt-1 text-sm leading-snug text-[color:var(--color-ink-soft)]">{item.reason}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}

          {kit.items.length > 0 && (
            <div className="mt-5 rounded-[18px] bg-[color:var(--color-ink)] p-4 text-[color:var(--color-paper)]">
              <div className="flex items-baseline justify-between" data-tabular>
                <span className="text-sm text-white/75">{kit.items.length} items · kit total</span>
                <span className="text-xl font-semibold" data-testid="kit-total">
                  {formatINR(kit.total)}
                </span>
              </div>
              {budget && (
                <>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/15">
                    <div className="h-full rounded-full bg-[color:var(--color-highlighter)]" style={{ width: `${Math.min(100, (kit.total / budget) * 100)}%` }} />
                  </div>
                  <p className="mt-1.5 text-xs text-white/75" data-tabular data-testid="kit-budget">
                    {formatINR(budget - kit.total)} under your {formatINR(budget)} budget
                  </p>
                </>
              )}
              <div className="mt-4 flex flex-wrap gap-2">
                <button type="button" onClick={addAll} disabled={adding || added} className="btn flex-1 bg-[color:var(--color-highlighter)] text-[color:var(--color-ink)] hover:brightness-95" data-testid="kit-add-all">
                  {added ? <><Check size={17} /> Added to cart</> : adding ? "Adding…" : <><ShoppingBag size={17} /> Add all {kit.items.length} items to cart</>}
                </button>
                <button type="button" onClick={() => { setKit(null); setQuery(""); inputRef.current?.focus(); }} className="btn border border-white/25 text-white hover:bg-white/10">
                  <RotateCcw size={16} /> Start over
                </button>
              </div>
            </div>
          )}
          <p className="mt-3 text-xs text-[color:var(--color-faint)]">Only in-stock items are suggested, at today&apos;s prices. Bulk discounts and labels apply in your cart.</p>
        </div>
      )}
    </div>
  );
}

export function KitBuilderModal() {
  const { isOpen, closeKitBuilder, seed } = useKitModal();
  return (
    <Modal open={isOpen} onClose={closeKitBuilder} label="AI Kit Builder" className="max-w-2xl" testId="kit-modal">
      <KitBuilder key={seed + String(isOpen)} initial={seed} />
    </Modal>
  );
}
