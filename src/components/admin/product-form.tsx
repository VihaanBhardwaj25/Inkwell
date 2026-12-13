"use client";

import clsx from "clsx";
import { Check } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState } from "react";
import { toast } from "sonner";
import type { AdminFormState } from "@/app/actions/admin";
import { CATEGORIES } from "@/lib/catalog";

type Values = {
  name: string;
  brand: string;
  category: string;
  price: string;
  stock: string;
  imageUrl: string;
  description: string;
  tags: string;
  isActive: boolean;
};

export function ProductForm({
  action,
  initial,
  gallery,
  mode,
  viewHref,
}: {
  action: (prev: AdminFormState, fd: FormData) => Promise<AdminFormState>;
  initial: Values;
  gallery: string[];
  mode: "create" | "edit";
  viewHref?: string;
}) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState(action, undefined);
  const [image, setImage] = useState(initial.imageUrl);
  const [name, setName] = useState(initial.name);
  const [price, setPrice] = useState(initial.price);
  const fe = state?.fieldErrors ?? {};

  useEffect(() => {
    if (state?.ok) {
      toast.success(state.message ?? "Saved");
      if (mode === "create" && state.id) router.push(`/admin/products/${state.id}?created=1`);
      else router.refresh();
    } else if (state?.error) toast.error(state.error);
  }, [state, mode, router]);

  const err = (k: string) => (fe[k] ? <p className="mt-1.5 text-sm text-[color:var(--color-danger)]">{fe[k]}</p> : null);

  return (
    <form action={formAction} className="grid gap-6 xl:grid-cols-[1fr_18rem]" data-testid="product-form" noValidate>
      <div className="paper-card space-y-5 p-5 sm:p-7">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="label" htmlFor="name">Product name</label>
            <input id="name" name="name" className="field" defaultValue={initial.name} onChange={(e) => setName(e.target.value)} aria-invalid={Boolean(fe.name)} data-testid="pf-name" />
            {err("name")}
          </div>
          <div>
            <label className="label" htmlFor="brand">Brand</label>
            <input id="brand" name="brand" className="field" defaultValue={initial.brand} aria-invalid={Boolean(fe.brand)} list="brand-list" data-testid="pf-brand" />
            <datalist id="brand-list">
              {["Apsara", "Brustro", "Camlin", "Casio", "Cello", "Classmate", "Doms", "Faber-Castell", "JK Paper", "Kangaro", "Kokuyo", "Navneet", "Pilot", "Staedtler", "Tombow", "Uni-ball"].map((b) => (
                <option key={b} value={b} />
              ))}
            </datalist>
            {err("brand")}
          </div>
          <div>
            <label className="label" htmlFor="category">Category</label>
            <select id="category" name="category" className="field" defaultValue={initial.category} aria-invalid={Boolean(fe.category)} data-testid="pf-category">
              <option value="">Choose…</option>
              {CATEGORIES.map((c) => (
                <option key={c.slug} value={c.slug}>{c.label}</option>
              ))}
            </select>
            {err("category")}
          </div>
          <div>
            <label className="label" htmlFor="price">Price (₹)</label>
            <input id="price" name="price" className="field" inputMode="decimal" defaultValue={initial.price} onChange={(e) => setPrice(e.target.value)} aria-invalid={Boolean(fe.price)} data-testid="pf-price" />
            {err("price")}
          </div>
          <div>
            <label className="label" htmlFor="stock">Stock</label>
            <input id="stock" name="stock" className="field" inputMode="numeric" defaultValue={initial.stock} aria-invalid={Boolean(fe.stock)} data-testid="pf-stock" />
            {err("stock")}
          </div>
          <div className="sm:col-span-2">
            <label className="label" htmlFor="description">Description</label>
            <textarea id="description" name="description" className="field min-h-28" defaultValue={initial.description} aria-invalid={Boolean(fe.description)} data-testid="pf-description" />
            {err("description")}
          </div>
          <div className="sm:col-span-2">
            <label className="label" htmlFor="tags">Tags <span className="font-normal text-[color:var(--color-faint)]">(comma separated — helps search and the AI Kit Builder)</span></label>
            <input id="tags" name="tags" className="field" defaultValue={initial.tags} placeholder="watercolour, beginner, school" />
          </div>
        </div>

        <fieldset>
          <legend className="label">Image</legend>
          <input name="imageUrl" className="field" value={image} onChange={(e) => setImage(e.target.value)} placeholder="https://… or choose a studio illustration below" aria-invalid={Boolean(fe.imageUrl)} data-testid="pf-image" />
          {err("imageUrl")}
          <p className="mt-3 text-sm text-[color:var(--color-graphite)]">Or pick one of InkWell&apos;s studio illustrations:</p>
          <div className="mt-2 grid max-h-56 grid-cols-6 gap-2 overflow-y-auto rounded-[12px] bg-[color:var(--color-linen)]/60 p-2 sm:grid-cols-8">
            {gallery.map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setImage(g)}
                className={clsx("relative aspect-square overflow-hidden rounded-[8px] ring-offset-2 transition", image === g ? "ring-2 ring-[color:var(--color-cobalt)]" : "hover:opacity-80")}
                aria-label={`Use ${g.split("/").pop()}`}
              >
                <Image src={g} alt="" fill sizes="64px" className="object-cover" />
                {image === g && <Check size={16} className="absolute right-1 top-1 rounded-full bg-[color:var(--color-cobalt)] p-0.5 text-white" />}
              </button>
            ))}
          </div>
        </fieldset>

        <label className="flex items-center gap-2.5">
          <input type="checkbox" name="isActive" defaultChecked={initial.isActive} className="h-4 w-4 accent-[color:var(--color-cobalt)]" />
          <span className="font-medium">Visible on the storefront</span>
        </label>

        <div className="flex flex-wrap gap-2">
          <button className="btn btn-primary" disabled={pending} data-testid="pf-submit">
            {pending ? "Saving…" : mode === "create" ? "Create product" : "Save changes"}
          </button>
          {viewHref && (
            <Link href={viewHref} className="btn btn-ghost" target="_blank">
              View on storefront
            </Link>
          )}
        </div>
      </div>

      <aside className="xl:sticky xl:top-24 xl:self-start">
        <p className="mb-2 text-sm font-semibold">Card preview</p>
        <div className="paper-card overflow-hidden">
          <div className="relative aspect-square bg-[color:var(--color-linen-deep)]">
            {image && (image.startsWith("/") || image.startsWith("https://")) ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={image} alt="" className="absolute inset-0 h-full w-full object-cover" />
            ) : (
              <span className="absolute inset-0 grid place-items-center text-sm text-[color:var(--color-faint)]">No image yet</span>
            )}
          </div>
          <div className="p-4">
            <p className="line-clamp-2 font-medium">{name || "Product name"}</p>
            <p className="mt-1 text-lg font-semibold" data-tabular>{price ? `₹${Number(price).toLocaleString("en-IN")}` : "₹—"}</p>
          </div>
        </div>
      </aside>
    </form>
  );
}
