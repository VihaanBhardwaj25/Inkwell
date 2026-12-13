"use client";

import { Plus, Search, Trash2 } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import type { AdminFormState } from "@/app/actions/admin";
import { formatINR } from "@/lib/money";
import { priceCart } from "@/lib/pricing";
import { QuantityStepper } from "../ui";

type P = { id: number; name: string; brand: string; price: number; stock: number; imageUrl: string; category: string };

export function ClassListForm({
  action,
  products,
  initial,
  gallery,
  mode,
}: {
  action: (prev: AdminFormState, fd: FormData) => Promise<AdminFormState>;
  products: P[];
  initial: { name: string; gradeLabel: string; description: string; imageUrl: string; isActive: boolean; items: { productId: number; quantity: number }[] };
  gallery: string[];
  mode: "create" | "edit";
}) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState(action, undefined);
  const [items, setItems] = useState(initial.items);
  const [q, setQ] = useState("");
  const [image, setImage] = useState(initial.imageUrl || gallery[0] || "");
  const byId = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);
  const fe = state?.fieldErrors ?? {};

  useEffect(() => {
    if (state?.ok) {
      toast.success(state.message ?? "Saved");
      if (mode === "create" && state.id) router.push(`/admin/class-lists/${state.id}`);
      else router.refresh();
    } else if (state?.error) toast.error(state.error);
  }, [state, mode, router]);

  const matches = q.trim()
    ? products.filter((p) => `${p.name} ${p.brand} ${p.category}`.toLowerCase().includes(q.trim().toLowerCase()) && !items.some((i) => i.productId === p.id)).slice(0, 8)
    : [];
  const totals = priceCart(items.map((i) => ({ unitPrice: byId.get(i.productId)?.price ?? 0, quantity: i.quantity })));

  return (
    <form action={formAction} className="grid gap-6 xl:grid-cols-[1fr_20rem]" data-testid="class-list-form" noValidate>
      <input type="hidden" name="items" value={JSON.stringify(items)} />
      <input type="hidden" name="imageUrl" value={image} />
      <div className="paper-card space-y-5 p-5 sm:p-7">
        <div className="grid gap-4 sm:grid-cols-[1fr_12rem]">
          <div>
            <label className="label" htmlFor="cl-name">List name</label>
            <input id="cl-name" name="name" className="field" defaultValue={initial.name} placeholder="Class 6 Science Kit" aria-invalid={Boolean(fe.name)} data-testid="cl-name" />
            {fe.name && <p className="mt-1.5 text-sm text-[color:var(--color-danger)]">{fe.name}</p>}
          </div>
          <div>
            <label className="label" htmlFor="cl-grade">Grade / audience</label>
            <input id="cl-grade" name="gradeLabel" className="field" defaultValue={initial.gradeLabel} placeholder="Class 6" aria-invalid={Boolean(fe.gradeLabel)} data-testid="cl-grade" />
            {fe.gradeLabel && <p className="mt-1.5 text-sm text-[color:var(--color-danger)]">{fe.gradeLabel}</p>}
          </div>
        </div>
        <div>
          <label className="label" htmlFor="cl-desc">Description</label>
          <textarea id="cl-desc" name="description" className="field min-h-24" defaultValue={initial.description} aria-invalid={Boolean(fe.description)} data-testid="cl-description" />
          {fe.description && <p className="mt-1.5 text-sm text-[color:var(--color-danger)]">{fe.description}</p>}
        </div>

        <div>
          <p className="label">Products in this list</p>
          <div className="relative">
            <Search size={16} className="absolute left-3.5 top-3.5 text-[color:var(--color-graphite)]" />
            <input className="field pl-10" placeholder="Search the catalogue to add items" value={q} onChange={(e) => setQ(e.target.value)} data-testid="cl-search" />
            {matches.length > 0 && (
              <ul className="glass-strong absolute z-10 mt-1 w-full overflow-hidden rounded-[14px] p-1 shadow-[var(--shadow-lift)]">
                {matches.map((p) => (
                  <li key={p.id}>
                    <button
                      type="button"
                      className="flex w-full items-center gap-3 rounded-[10px] p-2 text-left text-sm hover:bg-[color:var(--color-ink)]/5"
                      onClick={() => {
                        setItems((it) => [...it, { productId: p.id, quantity: 1 }]);
                        setQ("");
                      }}
                      data-testid="cl-add-result"
                    >
                      <Plus size={15} className="text-[color:var(--color-cobalt)]" />
                      <span className="flex-1 truncate">{p.brand} {p.name}</span>
                      <span data-tabular>{formatINR(p.price)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
          {fe.items && <p className="mt-1.5 text-sm text-[color:var(--color-danger)]">{fe.items}</p>}
          <ul className="mt-3 space-y-2">
            {items.map((i, idx) => {
              const p = byId.get(i.productId);
              if (!p) return null;
              return (
                <li key={i.productId} className="flex items-center gap-3 rounded-[12px] bg-[color:var(--color-linen)]/50 p-2 text-sm">
                  <span className="relative h-10 w-10 shrink-0 overflow-hidden rounded-[8px] bg-white">
                    <Image src={p.imageUrl.startsWith("/") ? p.imageUrl : "/products/placeholder.webp"} alt="" fill sizes="40px" className="object-cover" />
                  </span>
                  <span className="min-w-0 flex-1 truncate">{p.brand} {p.name}</span>
                  <QuantityStepper size="sm" value={i.quantity} max={50} onChange={(v) => setItems((it) => it.map((x, j) => (j === idx ? { ...x, quantity: v } : x)))} />
                  <button type="button" onClick={() => setItems((it) => it.filter((_, j) => j !== idx))} className="rounded-full p-1.5 hover:bg-black/5" aria-label={`Remove ${p.name}`}>
                    <Trash2 size={15} />
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        <fieldset>
          <legend className="label">Cover image</legend>
          <div className="grid max-h-44 grid-cols-6 gap-2 overflow-y-auto rounded-[12px] bg-[color:var(--color-linen)]/60 p-2 sm:grid-cols-8">
            {gallery.map((g) => (
              <button key={g} type="button" onClick={() => setImage(g)} className={`relative aspect-square overflow-hidden rounded-[8px] ${image === g ? "ring-2 ring-[color:var(--color-cobalt)] ring-offset-2" : ""}`} aria-label={`Use ${g.split("/").pop()}`}>
                <Image src={g} alt="" fill sizes="64px" className="object-cover" />
              </button>
            ))}
          </div>
          {fe.imageUrl && <p className="mt-1.5 text-sm text-[color:var(--color-danger)]">{fe.imageUrl}</p>}
        </fieldset>

        <label className="flex items-center gap-2.5">
          <input type="checkbox" name="isActive" defaultChecked={initial.isActive} className="h-4 w-4 accent-[color:var(--color-cobalt)]" />
          <span className="font-medium">Show on the Class lists page</span>
        </label>
        <button className="btn btn-primary" disabled={pending} data-testid="cl-submit">
          {pending ? "Saving…" : mode === "create" ? "Create class list" : "Save class list"}
        </button>
      </div>
      <aside className="xl:sticky xl:top-24 xl:self-start">
        <div className="paper-card p-5" data-tabular>
          <p className="text-sm text-[color:var(--color-graphite)]">{items.length} products · {totals.itemCount} pieces</p>
          <p className="mt-1 text-2xl font-semibold">{formatINR(totals.merchandiseTotal)}</p>
          {totals.bulkDiscount > 0 && <p className="text-sm text-[color:var(--color-viridian)]">Includes {formatINR(totals.bulkDiscount)} bulk discount</p>}
        </div>
      </aside>
    </form>
  );
}
