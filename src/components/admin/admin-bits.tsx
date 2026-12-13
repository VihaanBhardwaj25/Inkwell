"use client";

import { Minus, Plus, RefreshCw, Sparkles, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { adjustStock, deleteClassList, regenerateSummaries, updateOrderStatus } from "@/app/actions/admin";
import { ORDER_STATUSES } from "@/lib/catalog";

export function OrderStatusSelect({ orderId, status }: { orderId: string; status: string }) {
  const router = useRouter();
  const [value, setValue] = useState(status);
  const [pending, start] = useTransition();
  return (
    <select
      value={value}
      disabled={pending}
      aria-label="Order status"
      className="field !w-auto !py-1.5 text-sm"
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
    <span className="inline-flex items-center gap-1" data-tabular>
      <button type="button" className="rounded-full p-1 hover:bg-black/5 disabled:opacity-30" disabled={pending || value <= 0} onClick={() => change(-1)} aria-label="Decrease stock">
        <Minus size={13} />
      </button>
      <span className={value === 0 ? "w-8 text-center font-semibold text-[color:var(--color-danger)]" : value <= 10 ? "w-8 text-center font-semibold text-[#8a5a00]" : "w-8 text-center"} data-testid="admin-stock">
        {value}
      </span>
      <button type="button" className="rounded-full p-1 hover:bg-black/5 disabled:opacity-30" disabled={pending} onClick={() => change(10)} aria-label="Add 10 to stock" title="Restock +10">
        <Plus size={13} />
      </button>
    </span>
  );
}

export function RegenerateSummariesButton() {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      className="btn btn-ghost btn-sm"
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
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      className="btn btn-ghost btn-sm text-[color:var(--color-danger)]"
      disabled={pending}
      onClick={() => {
        if (!confirm(`Delete “${name}”? Shoppers will no longer see it.`)) return;
        start(async () => {
          const res = await deleteClassList(id);
          if (res.ok) {
            toast.success(res.message);
            router.push("/admin/class-lists");
            router.refresh();
          } else toast.error(res.error);
        });
      }}
    >
      <Trash2 size={15} /> Delete
    </button>
  );
}
