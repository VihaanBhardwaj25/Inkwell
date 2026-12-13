"use client";

import clsx from "clsx";
import { AlertCircle, ArrowUpRight, ChevronDown, EyeOff, ImageOff, Loader2, Plus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import type { AdminFormState } from "@/app/actions/admin";
import { CATEGORIES, categoryLabel, stockState } from "@/lib/catalog";
import { Field, FormSection, ImagePicker, SaveBar, SaveStatus, Switch } from "./form-bits";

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

const BRANDS = [
  "Apsara",
  "Brustro",
  "Camlin",
  "Casio",
  "Cello",
  "Classmate",
  "Doms",
  "Faber-Castell",
  "JK Paper",
  "Kangaro",
  "Kokuyo",
  "Navneet",
  "Pilot",
  "Staedtler",
  "Tombow",
  "Uni-ball",
];

const inr = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 });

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
  const formRef = useRef<HTMLFormElement>(null);
  const [state, formAction, pending] = useActionState(action, undefined);
  const [v, setV] = useState<Values>(initial);
  // Fields edited since the last server response: their errors clear and "saved" turns into "unsaved".
  const [edited, setEdited] = useState<{ s: AdminFormState; keys: string[] }>({ s: undefined, keys: [] });
  const editedKeys = edited.s === state ? edited.keys : [];

  const set = <K extends keyof Values>(k: K, val: Values[K]) => {
    setV((s) => ({ ...s, [k]: val }));
    setEdited((e) => ({ s: state, keys: e.s === state ? Array.from(new Set([...e.keys, k])) : [k] }));
  };

  const fe = state?.fieldErrors ?? {};
  const err = (k: string) => (fe[k] && !editedKeys.includes(k) ? fe[k] : undefined);
  const invalid = (k: string) => Boolean(err(k));

  useEffect(() => {
    if (state?.ok) {
      toast.success(state.message ?? "Saved");
      if (mode === "create" && state.id) router.push(`/admin/products/${state.id}?created=1`);
      else router.refresh();
    } else if (state?.error) {
      toast.error(state.error);
      const first = formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]');
      if (first) {
        first.scrollIntoView({ block: "center", behavior: "smooth" });
        first.focus({ preventScroll: true });
      }
    }
  }, [state, mode, router]);

  // ⌘S / Ctrl+S saves.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        formRef.current?.requestSubmit();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const dirty = (Object.keys(initial) as (keyof Values)[]).some((k) => v[k] !== initial[k]);
  const justSaved = Boolean(state?.ok) && editedKeys.length === 0;
  const priceNum = Number(v.price);
  const stockNum = Number(v.stock);
  const stockOk = v.stock.trim() !== "" && Number.isFinite(stockNum);
  const stockInfo = stockOk ? stockState(stockNum) : null;
  const tags = Array.from(
    new Set(
      v.tags
        .split(",")
        .map((t) => t.trim().toLowerCase())
        .filter(Boolean),
    ),
  ).slice(0, 16);
  const descLen = v.description.trim().length;
  const previewable = v.imageUrl.startsWith("/") || /^https:\/\/\S+\.\S+/.test(v.imageUrl);

  return (
    <form
      ref={formRef}
      // Submit manually (not via the `action` prop) so React doesn't reset the fields after a failed save.
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        startTransition(() => formAction(fd));
      }}
      className="grid gap-4 pb-32 xl:grid-cols-[minmax(0,1fr)_340px] xl:gap-6 xl:pb-0"
      data-testid="product-form"
      noValidate
    >
      <div className="min-w-0 space-y-4">
        {state?.error && Object.keys(fe).length > 0 && editedKeys.length < Object.keys(fe).length && (
          <div className="flex items-start gap-3 rounded-[16px] bg-danger/[0.06] p-4 text-[14px] text-danger ring-1 ring-inset ring-danger/15" role="alert">
            <AlertCircle size={18} className="mt-px shrink-0" aria-hidden />
            <div>
              <p className="font-semibold">{state.error}</p>
              <p className="mt-0.5 text-danger/80">
                {Object.keys(fe).length === 1 ? "One field needs" : `${Object.keys(fe).length} fields need`} attention before this can be saved.
              </p>
            </div>
          </div>
        )}

        <FormSection title="Basics" description="What shoppers see first, and what search and the AI Kit Builder match on.">
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Product name" htmlFor="name" error={err("name")} className="sm:col-span-2">
              <input
                id="name"
                name="name"
                className="field"
                value={v.name}
                onChange={(e) => set("name", e.target.value)}
                placeholder="e.g. V7 Hi-Tecpoint Liquid Ink Pen, Blue"
                aria-invalid={invalid("name")}
                aria-describedby={invalid("name") ? "name-error" : undefined}
                data-testid="pf-name"
              />
            </Field>
            <Field label="Brand" htmlFor="brand" error={err("brand")}>
              <input
                id="brand"
                name="brand"
                className="field"
                value={v.brand}
                onChange={(e) => set("brand", e.target.value)}
                aria-invalid={invalid("brand")}
                aria-describedby={invalid("brand") ? "brand-error" : undefined}
                list="brand-list"
                placeholder="e.g. Pilot"
                autoComplete="off"
                data-testid="pf-brand"
              />
              <datalist id="brand-list">
                {BRANDS.map((b) => (
                  <option key={b} value={b} />
                ))}
              </datalist>
            </Field>
            <Field label="Category" htmlFor="category" error={err("category")}>
              <div className="relative">
                <select
                  id="category"
                  name="category"
                  className={clsx("field cursor-pointer appearance-none pr-10", !v.category && "text-ink-3")}
                  value={v.category}
                  onChange={(e) => set("category", e.target.value)}
                  aria-invalid={invalid("category")}
                  aria-describedby={invalid("category") ? "category-error" : undefined}
                  data-testid="pf-category"
                >
                  <option value="">Choose…</option>
                  {CATEGORIES.map((c) => (
                    <option key={c.slug} value={c.slug} className="text-ink">
                      {c.label}
                    </option>
                  ))}
                </select>
                <ChevronDown size={16} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-ink-2" aria-hidden />
              </div>
            </Field>
            <Field
              label="Description"
              htmlFor="description"
              error={err("description")}
              hint={descLen < 20 ? "At least 20 characters. One or two clear sentences work best." : undefined}
              labelAside={<span data-tabular>{v.description.length} / 1200</span>}
              className="sm:col-span-2"
            >
              <textarea
                id="description"
                name="description"
                className="field min-h-32 resize-y leading-relaxed"
                value={v.description}
                onChange={(e) => set("description", e.target.value)}
                maxLength={1200}
                aria-invalid={invalid("description")}
                aria-describedby={invalid("description") ? "description-error" : undefined}
                data-testid="pf-description"
              />
            </Field>
            <Field
              label="Tags"
              htmlFor="tags"
              hint={tags.length ? undefined : "Comma separated. Helps search and the AI Kit Builder."}
              className="sm:col-span-2"
              labelAside="Optional"
            >
              <input
                id="tags"
                name="tags"
                className="field"
                value={v.tags}
                onChange={(e) => set("tags", e.target.value)}
                placeholder="watercolour, beginner, school"
              />
              {tags.length > 0 && (
                <ul className="mt-2.5 flex flex-wrap gap-1.5" aria-label="Tags">
                  {tags.map((t) => (
                    <li key={t} className="rounded-full bg-tile px-2.5 py-1 text-[12px] font-medium text-ink-2">
                      {t}
                    </li>
                  ))}
                </ul>
              )}
            </Field>
          </div>
        </FormSection>

        <FormSection title="Pricing and stock" description="Buying 10 or more of one item applies the 10% bulk discount automatically.">
          <div className="grid gap-5 sm:grid-cols-2">
            <Field
              label="Price"
              htmlFor="price"
              error={err("price")}
              hint={priceNum > 0 ? <span data-tabular>10 or more: ₹{inr.format(Math.round(priceNum * 90) / 100)} each</span> : "In rupees, e.g. 149"}
            >
              <div className="relative">
                <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[17px] text-ink-2">₹</span>
                <input
                  id="price"
                  name="price"
                  className="field pl-9"
                  inputMode="decimal"
                  value={v.price}
                  onChange={(e) => set("price", e.target.value)}
                  placeholder="0"
                  aria-invalid={invalid("price")}
                  aria-describedby={invalid("price") ? "price-error" : undefined}
                  data-tabular
                  data-testid="pf-price"
                />
              </div>
            </Field>
            <Field
              label="Stock"
              htmlFor="stock"
              error={err("stock")}
              hint={
                stockInfo ? (
                  <span className="inline-flex items-center gap-1.5">
                    Shows as
                    <span className={clsx("font-medium", stockInfo.tone === "ok" ? "text-success" : stockInfo.tone === "low" ? "text-warning" : "text-danger")}>
                      “{stockInfo.label}”
                    </span>
                  </span>
                ) : (
                  "Units on hand"
                )
              }
            >
              <div className="relative">
                <input
                  id="stock"
                  name="stock"
                  className="field pr-16"
                  inputMode="numeric"
                  value={v.stock}
                  onChange={(e) => set("stock", e.target.value)}
                  placeholder="0"
                  aria-invalid={invalid("stock")}
                  aria-describedby={invalid("stock") ? "stock-error" : undefined}
                  data-tabular
                  data-testid="pf-stock"
                />
                <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[15px] text-ink-3">units</span>
              </div>
            </Field>
          </div>
        </FormSection>

        <FormSection title="Media" description="Pick a studio render, or paste an https:// image URL. Renders sit on a soft grey tile in the shop.">
          <Field label="Image URL" htmlFor="imageUrl" error={err("imageUrl")}>
            <input
              id="imageUrl"
              name="imageUrl"
              className="field"
              value={v.imageUrl}
              onChange={(e) => set("imageUrl", e.target.value)}
              placeholder="https://… or choose a render below"
              aria-invalid={invalid("imageUrl")}
              aria-describedby={invalid("imageUrl") ? "imageUrl-error" : undefined}
              data-testid="pf-image"
            />
          </Field>
          <div className="mt-6">
            <ImagePicker images={gallery} value={v.imageUrl} onPick={(g) => set("imageUrl", g)} invalid={invalid("imageUrl")} />
          </div>
        </FormSection>

        <FormSection title="Visibility">
          <Switch
            name="isActive"
            checked={v.isActive}
            onChange={(on) => set("isActive", on)}
            label="Visible on the storefront"
            description="Hidden products stay here in the admin but disappear from the shop and search."
          />
        </FormSection>
      </div>

      <aside className="min-w-0 space-y-4 xl:sticky xl:top-[76px] xl:self-start">
        <div className="rounded-[24px] bg-white p-4 ring-1 ring-black/[0.08] xl:p-5">
          <div className="mb-3 flex items-center justify-between gap-3">
            <p className="text-[13px] font-medium text-ink-2">Storefront preview</p>
            {!v.isActive && (
              <span className="inline-flex items-center gap-1 rounded-full bg-tile px-2.5 py-1 text-[12px] font-medium text-ink-2">
                <EyeOff size={12} aria-hidden /> Hidden
              </span>
            )}
          </div>
          {/* mirrors <ProductCard> */}
          <div className="grid grid-cols-[112px_minmax(0,1fr)] items-center gap-4 sm:grid-cols-[148px_minmax(0,1fr)] xl:block" aria-hidden>
            <div className={clsx("relative aspect-square overflow-hidden rounded-[18px] bg-tile xl:rounded-[24px]", !v.isActive && "opacity-60")}>
              {previewable ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={v.imageUrl}
                  src={v.imageUrl}
                  alt=""
                  className={clsx("absolute inset-0 h-full w-full animate-fade-up object-cover", stockInfo?.tone === "out" && "opacity-50 grayscale")}
                  onError={(e) => (e.currentTarget.style.visibility = "hidden")}
                />
              ) : (
                <span className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-[13px] text-ink-3">
                  <ImageOff size={22} strokeWidth={1.6} />
                  <span className="hidden xl:inline">Choose an image</span>
                </span>
              )}
              {stockInfo && stockInfo.tone !== "ok" && (
                <span
                  className={clsx(
                    "absolute left-2.5 top-2.5 rounded-full px-2 py-0.5 text-[11px] font-semibold backdrop-blur-xl xl:left-4 xl:top-4 xl:px-2.5 xl:py-1 xl:text-[12px]",
                    stockInfo.tone === "out" ? "bg-black/70 text-white" : "bg-white/80 text-warning",
                  )}
                >
                  {stockInfo.label}
                </span>
              )}
              <span className="absolute right-3 top-3 hidden h-9 w-9 place-items-center rounded-full bg-white/85 text-ink shadow-[0_2px_10px_rgb(0_0_0/0.08)] backdrop-blur-xl xl:grid">
                <Plus size={18} strokeWidth={2.2} />
              </span>
            </div>
            <div className="min-w-0 xl:px-1 xl:pt-4">
              <p className="truncate text-[13px] text-ink-2">{v.brand || "Brand"}</p>
              <h3 className={clsx("mt-0.5 line-clamp-2 text-[17px] font-semibold leading-snug tracking-[-0.018em]", !v.name && "text-ink-3")}>
                {v.name || "Product name"}
              </h3>
              <div className="mt-2 flex items-center justify-between gap-2">
                <p className="text-[17px]" data-tabular>
                  {priceNum > 0 ? `₹${inr.format(priceNum)}` : <span className="text-ink-3">₹—</span>}
                </p>
                {v.category && <span className="text-[13px] text-ink-3">{categoryLabel(v.category)}</span>}
              </div>
            </div>
          </div>
        </div>

        <SaveBar>
          <div className="flex items-center gap-3 xl:flex-col xl:items-stretch">
            <div className="min-w-0 flex-1 xl:order-2 xl:flex-none">
              {pending ? (
                <SaveStatus tone="idle">Saving…</SaveStatus>
              ) : mode === "edit" ? (
                justSaved ? (
                  <SaveStatus tone="saved">{state?.message ?? "Changes saved."}</SaveStatus>
                ) : dirty ? (
                  <SaveStatus tone="dirty">Unsaved changes</SaveStatus>
                ) : (
                  <SaveStatus tone="idle">No changes</SaveStatus>
                )
              ) : (
                <SaveStatus tone="idle">{v.isActive ? "Goes live when created" : "Will be created hidden"}</SaveStatus>
              )}
              {viewHref && (
                <Link
                  href={viewHref}
                  target="_blank"
                  className="mt-0.5 hidden items-center gap-0.5 text-[13px] text-link hover:underline sm:inline-flex xl:mt-3"
                >
                  View on storefront <ArrowUpRight size={13} aria-hidden />
                </Link>
              )}
            </div>
            <button className="btn btn-primary shrink-0 px-6 xl:order-1 xl:w-full" disabled={pending} data-testid="pf-submit">
              {pending && <Loader2 size={17} className="animate-spin" aria-hidden />}
              {pending ? "Saving…" : mode === "create" ? "Create product" : "Save changes"}
            </button>
          </div>
          <p className="mt-3 hidden text-center text-[12px] text-ink-3 xl:block">
            Save anytime with <kbd className="font-sans font-medium text-ink-2">⌘S</kbd> or <kbd className="font-sans font-medium text-ink-2">Ctrl S</kbd>
          </p>
        </SaveBar>
      </aside>
    </form>
  );
}
