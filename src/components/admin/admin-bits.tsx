"use client";

import clsx from "clsx";
import { Activity, AlertCircle, CheckCircle2, ChevronDown, Loader2, Minus, Plus, RefreshCw, Sparkles, Trash2 } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { adjustStock, deleteClassList, regenerateSummaries, testAIConnection, updateOrderStatus } from "@/app/actions/admin";
import type { OrderStatus } from "@/db/schema";
import { ORDER_STATUSES } from "@/lib/catalog";
import { Modal } from "../ui";
import { ORDER_TONE, StatusDot } from "./admin-ui";

export function OrderStatusSelect({ orderId, status, size = "sm" }: { orderId: string; status: string; size?: "sm" | "md" }) {
  const router = useRouter();
  const [value, setValue] = useState(status);
  const [pending, start] = useTransition();
  return (
    <span className={clsx("relative inline-flex items-center", pending && "opacity-70")}>
      <StatusDot tone={ORDER_TONE[value as OrderStatus] ?? "neutral"} className="pointer-events-none absolute left-3" />
      <select
        value={value}
        disabled={pending}
        aria-label="Order status"
        className={clsx(
          "cursor-pointer appearance-none rounded-full bg-tile pl-[26px] font-medium text-ink outline-none transition-colors hover:bg-tile-2 focus-visible:ring-4 focus-visible:ring-accent/20 disabled:cursor-wait",
          size === "md" ? "h-10 pr-9 text-[15px]" : "h-8 pr-8 text-[13px]",
        )}
        onChange={(e) => {
          const next = e.target.value;
          const prev = value;
          setValue(next);
          start(async () => {
            const res = await updateOrderStatus(orderId, next);
            if (res.ok) {
              toast.success(res.message);
              router.refresh();
            } else {
              setValue(prev);
              toast.error(res.error);
            }
          });
        }}
        data-testid="order-status-select"
      >
        {ORDER_STATUSES.map((s) => (
          <option key={s.value} value={s.value}>
            {s.label}
          </option>
        ))}
      </select>
      {pending ? (
        <Loader2 size={14} className={clsx("pointer-events-none absolute animate-spin text-ink-2", size === "md" ? "right-3.5" : "right-2.5")} aria-hidden />
      ) : (
        <ChevronDown
          size={14}
          strokeWidth={2.2}
          className={clsx("pointer-events-none absolute text-ink-2", size === "md" ? "right-3.5" : "right-2.5")}
          aria-hidden
        />
      )}
    </span>
  );
}

export function StockAdjuster({ productId, stock }: { productId: number; stock: number }) {
  const router = useRouter();
  const [value, setValue] = useState(stock);
  const [pending, start] = useTransition();
  const change = (delta: number) =>
    start(async () => {
      const res = await adjustStock(productId, delta);
      if (res.ok) {
        setValue(res.data.stock);
        router.refresh();
      } else toast.error(res.error);
    });
  return (
    <span className={clsx("inline-flex h-8 items-center rounded-full bg-tile p-[3px] transition-opacity", pending && "opacity-60")} data-tabular>
      <button
        type="button"
        className="grid h-[26px] w-[26px] place-items-center rounded-full text-ink-2 transition hover:bg-white hover:text-ink hover:shadow-[0_1px_2px_rgb(0_0_0/0.08)] disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:shadow-none"
        disabled={pending || value <= 0}
        onClick={() => change(-1)}
        aria-label="Decrease stock"
      >
        <Minus size={13} strokeWidth={2.2} />
      </button>
      <span
        className={clsx("min-w-[2.4rem] text-center text-[13px] font-semibold", value === 0 ? "text-danger" : value <= 10 ? "text-warning" : "text-ink")}
        data-testid="admin-stock"
      >
        {value}
      </span>
      <button
        type="button"
        className="flex h-[26px] items-center rounded-full px-2 text-[12px] font-semibold text-ink-2 transition hover:bg-white hover:text-ink hover:shadow-[0_1px_2px_rgb(0_0_0/0.08)] disabled:opacity-30"
        disabled={pending}
        onClick={() => change(10)}
        aria-label="Add 10 to stock"
        title="Restock +10"
      >
        <Plus size={11} strokeWidth={2.6} aria-hidden />
        10
      </button>
    </span>
  );
}

export function RegenerateSummariesButton({ className }: { className?: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      className={clsx("btn btn-secondary btn-sm", className)}
      disabled={pending}
      onClick={() =>
        start(async () => {
          const res = await regenerateSummaries();
          if (res.ok) toast.success(res.message);
          else toast.error(res.error);
          router.refresh();
        })
      }
    >
      {pending ? <RefreshCw size={15} className="animate-spin" /> : <Sparkles size={15} />}
      {pending ? "Regenerating…" : "Regenerate review summaries"}
    </button>
  );
}

export function DeleteClassListButton({ id, name }: { id: number; name: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  return (
    <>
      <button type="button" className="btn btn-sm bg-danger/[0.07] text-danger hover:bg-danger/[0.12]" disabled={pending} onClick={() => setOpen(true)}>
        <Trash2 size={15} /> Delete
      </button>
      <Modal open={open} onClose={() => !pending && setOpen(false)} label={`Delete ${name}`} className="max-w-[420px]">
        <div className="p-6 pt-7 sm:p-7">
          <span className="grid h-11 w-11 place-items-center rounded-full bg-danger/10 text-danger">
            <Trash2 size={19} />
          </span>
          <h2 className="mt-4 pr-8 text-[21px] font-semibold leading-snug tracking-[-0.022em]">Delete “{name}”?</h2>
          <p className="mt-2 text-[15px] text-ink-2">Shoppers will no longer see this list. Products in it are not affected. This can&apos;t be undone.</p>
          <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              className="btn btn-sm bg-black/[0.06] text-ink hover:bg-black/[0.1]"
              onClick={() => setOpen(false)}
              disabled={pending}
              data-autofocus
            >
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-sm bg-danger text-white hover:bg-[#c00013]"
              disabled={pending}
              onClick={() =>
                start(async () => {
                  const res = await deleteClassList(id);
                  if (res.ok) {
                    toast.success(res.message);
                    setOpen(false);
                    router.push("/admin/class-lists");
                    router.refresh();
                  } else toast.error(res.error);
                })
              }
            >
              {pending ? <Loader2 size={15} className="animate-spin" /> : <Trash2 size={15} />}
              {pending ? "Deleting…" : "Delete list"}
            </button>
          </div>
        </div>
      </Modal>
    </>
  );
}

export function TestAIButton({ className }: { className?: string }) {
  const [pending, start] = useTransition();
  const [result, setResult] = useState<{ model: string | null; errors: string[] } | null>(null);
  return (
    <div className={clsx("w-full", className)}>
      <button
        type="button"
        className="btn btn-secondary btn-sm w-full"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const res = await testAIConnection();
            if (res.ok) setResult(res.data);
            else toast.error(res.error);
          })
        }
        data-testid="test-ai"
      >
        {pending ? <Loader2 size={15} className="animate-spin" /> : <Activity size={15} />} {pending ? "Testing…" : "Test AI connection"}
      </button>
      <AnimatePresence initial={false}>
        {result && (
          <motion.div
            key={result.model ?? "none"}
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            <div className="mt-3 rounded-[14px] bg-tile p-3.5 text-[14px]" data-testid="ai-test-result" role="status">
              {result.model ? (
                <p className="flex items-start gap-2 font-medium text-success">
                  <CheckCircle2 size={17} className="mt-px shrink-0" aria-hidden />
                  <span>Working. Answered by {result.model}.</span>
                </p>
              ) : (
                <p className="flex items-start gap-2 font-medium text-warning">
                  <AlertCircle size={17} className="mt-px shrink-0" aria-hidden />
                  <span>No provider answered. The kit builder and summaries are using the offline fallback.</span>
                </p>
              )}
              {result.errors.length > 0 && (
                <ul className="mt-2 space-y-1 pl-[25px] text-[12px] leading-snug text-ink-2">
                  {result.errors.map((e) => {
                    // Provider SDKs sometimes include terminal colour codes; strip them for display.
                    const clean = e.replace(/\u001b\[[0-9;]*m/g, "").replace(/\[(?:\d+;)*\d+m/g, "");
                    return (
                      <li key={e} className="line-clamp-4 break-words" title={clean}>
                        {clean}
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
