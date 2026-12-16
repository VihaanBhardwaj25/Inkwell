"use client";

import clsx from "clsx";
import { AlertCircle, CornerDownLeft, Loader2, PackagePlus, Plus, Search, X } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { startTransition, useActionState, useEffect, useId, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import type { AdminFormState } from "@/app/actions/admin";
import { categoryLabel } from "@/lib/catalog";
import { formatINR } from "@/lib/money";
import { BULK_MIN_QTY, priceCart, priceLine } from "@/lib/pricing";
import { ProductImage } from "../product-image";
import { QuantityStepper } from "../ui";
import { Field, FieldError, FormSection, ImagePicker, SaveBar, SaveStatus, Switch } from "./form-bits";

type P = { id: number; name: string; brand: string; price: number; stock: number; imageUrl: string; category: string };
type Item = { productId: number; quantity: number };
type Initial = { name: string; gradeLabel: string; stream: string | null; description: string; imageUrl: string; isActive: boolean; items: Item[] };

const EASE = [0.22, 1, 0.36, 1] as const;

export function ClassListForm({
  action,
  products,
  initial,
  gallery,
  mode,
}: {
  action: (prev: AdminFormState, fd: FormData) => Promise<AdminFormState>;
  products: P[];
  initial: Initial;
  gallery: string[];
  mode: "create" | "edit";
}) {
  const router = useRouter();
  const reduce = useReducedMotion();
  const formRef = useRef<HTMLFormElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const listboxId = useId();
  const [state, formAction, pending] = useActionState(action, undefined);
  const [name, setName] = useState(initial.name);
  const [grade, setGrade] = useState(initial.gradeLabel);
  const [stream, setStream] = useState(initial.stream ?? "");
  const [description, setDescription] = useState(initial.description);
  const [isActive, setIsActive] = useState(initial.isActive);
  const [items, setItems] = useState<Item[]>(initial.items);
  const [image, setImage] = useState(initial.imageUrl || gallery[0] || "");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [hi, setHi] = useState(0);
  const [edited, setEdited] = useState<{ s: AdminFormState; keys: string[] }>({ s: undefined, keys: [] });
  const editedKeys = edited.s === state ? edited.keys : [];
  const touch = (k: string) => setEdited((e) => ({ s: state, keys: e.s === state ? Array.from(new Set([...e.keys, k])) : [k] }));

  const byId = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);
  const fe = state?.fieldErrors ?? {};
  const err = (k: string) => (fe[k] && !editedKeys.includes(k) ? fe[k] : undefined);

  useEffect(() => {
    if (state?.ok) {
      toast.success(state.message ?? "Saved");
      if (mode === "create" && state.id) router.push(`/admin/class-lists/${state.id}`);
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

  const term = q.trim().toLowerCase();
  const matches = term
    ? products.filter((p) => `${p.name} ${p.brand} ${p.category}`.toLowerCase().includes(term) && !items.some((i) => i.productId === p.id)).slice(0, 8)
    : [];
  const showResults = open && term.length > 0;
  const active = Math.min(hi, Math.max(0, matches.length - 1));
  const totals = priceCart(items.map((i) => ({ unitPrice: byId.get(i.productId)?.price ?? 0, quantity: i.quantity })));
  const outOfStock = items.filter((i) => (byId.get(i.productId)?.stock ?? 0) <= 0).length;

  const add = (p: P) => {
    setItems((it) => [...it, { productId: p.id, quantity: 1 }]);
    touch("items");
    setQ("");
    setHi(0);
    searchRef.current?.focus();
  };

  const sameItems =
    items.length === initial.items.length &&
    items.every((i, idx) => i.productId === initial.items[idx]?.productId && i.quantity === initial.items[idx]?.quantity);
  const dirty =
    name !== initial.name ||
    grade !== initial.gradeLabel ||
    stream !== (initial.stream ?? "") ||
    description !== initial.description ||
    isActive !== initial.isActive ||
    image !== (initial.imageUrl || gallery[0] || "") ||
    !sameItems;
  const justSaved = Boolean(state?.ok) && editedKeys.length === 0;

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
      data-testid="class-list-form"
      noValidate
    >
      <input type="hidden" name="items" value={JSON.stringify(items)} />
      <input type="hidden" name="imageUrl" value={image} />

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

        <FormSection title="Details" description="Shown on the Class lists page and on the list’s own page.">
          <div className="grid gap-5 sm:grid-cols-[minmax(0,1fr)_14rem]">
            <Field label="List name" htmlFor="cl-name" error={err("name")}>
              <input
                id="cl-name"
                name="name"
                className="field"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  touch("name");
                }}
                placeholder="Class 6 Science Kit"
                aria-invalid={Boolean(err("name"))}
                data-testid="cl-name"
              />
            </Field>
            <Field label="Grade or audience" htmlFor="cl-grade" error={err("gradeLabel")}>
              <input
                id="cl-grade"
                name="gradeLabel"
                className="field"
                value={grade}
                onChange={(e) => {
                  setGrade(e.target.value);
                  touch("gradeLabel");
                }}
                placeholder="Class 6"
                aria-invalid={Boolean(err("gradeLabel"))}
                data-testid="cl-grade"
              />
            </Field>
            <Field label="College stream" htmlFor="cl-stream" hint="Pick a stream to list this kit under College kits. Leave as School for class kits.">
              <select id="cl-stream" name="stream" className="field" value={stream} onChange={(e) => setStream(e.target.value)} data-testid="cl-stream">
                <option value="">School (no stream)</option>
                <option value="science">Science (Engineering)</option>
                <option value="commerce">Commerce</option>
                <option value="arts">Arts</option>
              </select>
            </Field>
            <Field
              label="Description"
              htmlFor="cl-desc"
              error={err("description")}
              hint={description.trim().length < 20 ? "Who it’s for and what it covers. At least 20 characters." : undefined}
              labelAside={<span data-tabular>{description.length} / 600</span>}
              className="sm:col-span-2"
            >
              <textarea
                id="cl-desc"
                name="description"
                className="field min-h-28 resize-y leading-relaxed"
                value={description}
                maxLength={600}
                onChange={(e) => {
                  setDescription(e.target.value);
                  touch("description");
                }}
                aria-invalid={Boolean(err("description"))}
                data-testid="cl-description"
              />
            </Field>
          </div>
        </FormSection>

        <FormSection
          title="Products"
          description="Search the catalogue to add items. Ten or more of one item gets the 10% bulk discount."
          action={
            items.length > 0 ? (
              <span className="shrink-0 rounded-full bg-tile px-2.5 py-1 text-[12px] font-semibold text-ink-2" data-tabular>
                {items.length}
              </span>
            ) : undefined
          }
        >
          <div className="relative">
            <label htmlFor="cl-search" className="sr-only">
              Search the catalogue
            </label>
            <Search size={17} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink-3" aria-hidden />
            <input
              ref={searchRef}
              id="cl-search"
              className="field pl-11"
              placeholder="Search the catalogue to add items"
              value={q}
              autoComplete="off"
              role="combobox"
              aria-expanded={showResults}
              aria-controls={listboxId}
              aria-activedescendant={showResults && matches[active] ? `${listboxId}-${matches[active].id}` : undefined}
              aria-invalid={Boolean(err("items"))}
              onChange={(e) => {
                setQ(e.target.value);
                setOpen(true);
                setHi(0);
              }}
              onFocus={() => setOpen(true)}
              onBlur={() => setOpen(false)}
              onKeyDown={(e) => {
                if (e.key === "ArrowDown") {
                  e.preventDefault();
                  setHi((h) => Math.min(matches.length - 1, h + 1));
                } else if (e.key === "ArrowUp") {
                  e.preventDefault();
                  setHi((h) => Math.max(0, h - 1));
                } else if (e.key === "Enter") {
                  e.preventDefault();
                  if (matches[active]) add(matches[active]);
                } else if (e.key === "Escape") {
                  setQ("");
                }
              }}
              data-testid="cl-search"
            />
            <AnimatePresence>
              {showResults && (
                <motion.div
                  initial={reduce ? false : { opacity: 0, y: -6, scale: 0.985 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -4, transition: { duration: 0.12 } }}
                  transition={{ duration: 0.22, ease: EASE }}
                  className="glass-strong absolute inset-x-0 top-full z-20 mt-2 origin-top overflow-hidden rounded-[18px] p-1.5 shadow-float ring-1 ring-black/[0.06]"
                >
                  {matches.length ? (
                    <ul id={listboxId} role="listbox" aria-label="Matching products" className="max-h-[352px] overflow-y-auto overscroll-contain">
                      {matches.map((p, i) => (
                        <li key={p.id} id={`${listboxId}-${p.id}`} role="option" aria-selected={i === active}>
                          <button
                            type="button"
                            tabIndex={-1}
                            className={clsx(
                              "flex w-full items-center gap-3 rounded-[12px] p-2 text-left text-[14px] transition-colors",
                              i === active ? "bg-black/[0.05]" : "hover:bg-black/[0.03]",
                            )}
                            onMouseDown={(e) => e.preventDefault()}
                            onMouseEnter={() => setHi(i)}
                            onClick={() => add(p)}
                            data-testid="cl-add-result"
                          >
                            <span className="relative h-10 w-10 shrink-0 overflow-hidden rounded-[10px] bg-tile">
                              <ProductImage src={p.imageUrl} alt="" sizes="40px" />
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block truncate font-medium">{p.name}</span>
                              <span className="block truncate text-[12px] text-ink-2">
                                {p.brand} · {categoryLabel(p.category)}
                                {p.stock <= 0 && <span className="text-danger"> · Out of stock</span>}
                              </span>
                            </span>
                            <span className="shrink-0 font-medium" data-tabular>
                              {formatINR(p.price)}
                            </span>
                            <span
                              className={clsx(
                                "hidden h-7 w-7 shrink-0 place-items-center rounded-full transition-colors sm:grid",
                                i === active ? "bg-accent text-accent-ink" : "bg-tile text-ink-2",
                              )}
                              aria-hidden
                            >
                              {i === active ? <CornerDownLeft size={13} strokeWidth={2.4} /> : <Plus size={14} strokeWidth={2.4} />}
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="px-3 py-4 text-center text-[14px] text-ink-2">No products match “{q.trim()}”, or they’re already in the list.</p>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          <FieldError>{err("items")}</FieldError>

          {items.length > 0 ? (
            <ul className="mt-3 divide-y divide-hair">
              <AnimatePresence initial={false}>
                {items.map((i, idx) => {
                  const p = byId.get(i.productId);
                  if (!p) return null;
                  const line = priceLine(p.price, i.quantity);
                  return (
                    <motion.li
                      key={i.productId}
                      layout={reduce ? false : "position"}
                      initial={reduce ? false : { opacity: 0, y: -8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={reduce ? { opacity: 0 } : { opacity: 0, x: 24, transition: { duration: 0.18 } }}
                      transition={{ duration: 0.35, ease: EASE }}
                      className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3 sm:flex-nowrap"
                    >
                      <span className="relative h-11 w-11 shrink-0 overflow-hidden rounded-[12px] bg-tile">
                        <ProductImage src={p.imageUrl} alt="" sizes="44px" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[14px] font-medium">{p.name}</p>
                        <p className="truncate text-[12px] text-ink-2" data-tabular>
                          {p.brand} · {formatINR(p.price)} each
                          {p.stock <= 0 && <span className="text-danger"> · Out of stock</span>}
                        </p>
                      </div>
                      <div className="flex w-full items-center gap-3 pl-14 sm:w-auto sm:pl-0">
                        <QuantityStepper
                          size="sm"
                          value={i.quantity}
                          max={50}
                          label={`Quantity of ${p.name}`}
                          onChange={(val) => {
                            setItems((it) => it.map((x, j) => (j === idx ? { ...x, quantity: val } : x)));
                            touch("items");
                          }}
                        />
                        <div className="ml-auto w-[5.5rem] text-right sm:ml-0" data-tabular>
                          <p className="text-[14px] font-semibold">{formatINR(line.total)}</p>
                          {line.bulkApplied ? (
                            <p className="text-[11px] font-medium text-success">Bulk −10%</p>
                          ) : (
                            i.quantity >= BULK_MIN_QTY - 3 && <p className="text-[11px] text-ink-3">{line.unitsToBulk} more for −10%</p>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setItems((it) => it.filter((_, j) => j !== idx));
                            touch("items");
                          }}
                          className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-ink-3 transition hover:bg-danger/[0.08] hover:text-danger"
                          aria-label={`Remove ${p.name}`}
                        >
                          <X size={16} strokeWidth={2.2} />
                        </button>
                      </div>
                    </motion.li>
                  );
                })}
              </AnimatePresence>
            </ul>
          ) : (
            <div className="mt-3 flex flex-col items-center rounded-[16px] border border-dashed border-black/[0.12] px-6 py-9 text-center">
              <span className="grid h-11 w-11 place-items-center rounded-full bg-tile text-ink-2">
                <PackagePlus size={20} aria-hidden />
              </span>
              <p className="mt-3 text-[15px] font-medium">No products yet</p>
              <p className="mt-1 text-[13px] text-ink-2">Search above and add at least two.</p>
            </div>
          )}
        </FormSection>

        <FormSection title="Cover" description="Shown on the list’s card. Kit renders first, then individual products.">
          <ImagePicker images={gallery} value={image} onPick={setImage} label="Cover images" invalid={Boolean(err("imageUrl"))} />
          <FieldError>{err("imageUrl")}</FieldError>
        </FormSection>

        <FormSection title="Visibility">
          <Switch
            name="isActive"
            checked={isActive}
            onChange={setIsActive}
            label="Show on the Class lists page"
            description="Hidden lists keep their link but don’t appear in the shop."
          />
        </FormSection>
      </div>

      <aside className="min-w-0 space-y-4 xl:sticky xl:top-[76px] xl:self-start">
        <div className="rounded-[24px] bg-paper p-4 ring-1 ring-black/[0.08] xl:p-5">
          <p className="mb-3 text-[13px] font-medium text-ink-2">Summary</p>
          <div className="grid grid-cols-[120px_minmax(0,1fr)] items-center gap-4 sm:grid-cols-[160px_minmax(0,1fr)] xl:block">
            <div className={clsx("relative aspect-[4/3] overflow-hidden rounded-[18px] bg-tile xl:rounded-[22px]", !isActive && "opacity-60")}>
              {image && <Image key={image} src={image} alt="" fill sizes="(min-width: 1280px) 300px, 160px" className="animate-fade-up object-cover" />}
              {grade && (
                <span className="absolute left-2.5 top-2.5 hidden max-w-[80%] truncate rounded-full bg-paper/80 px-2.5 py-[3px] text-[12px] font-semibold text-ink backdrop-blur-xl sm:inline-block xl:left-3.5 xl:top-3.5">
                  {grade}
                </span>
              )}
            </div>
            <div className="min-w-0 xl:px-1 xl:pt-4" data-tabular>
              <p className={clsx("line-clamp-2 text-[17px] font-semibold leading-snug tracking-[-0.018em] xl:text-[19px]", !name && "text-ink-3")}>
                {name || "List name"}
              </p>
              <p className="mt-1 text-[13px] text-ink-2">
                {items.length} {items.length === 1 ? "product" : "products"} · {totals.itemCount} {totals.itemCount === 1 ? "piece" : "pieces"}
              </p>
              <p className="mt-3 text-[24px] font-semibold leading-none tracking-[-0.025em] xl:text-[28px]">{formatINR(totals.merchandiseTotal)}</p>
              {totals.bulkDiscount > 0 && (
                <p className="mt-1.5 text-[13px] font-medium text-success">Includes {formatINR(totals.bulkDiscount)} bulk discount</p>
              )}
              {outOfStock > 0 && (
                <p className="mt-1.5 text-[13px] text-warning">
                  {outOfStock} {outOfStock === 1 ? "item is" : "items are"} out of stock
                </p>
              )}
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
                  <SaveStatus tone="saved">{state?.message ?? "Saved."}</SaveStatus>
                ) : dirty ? (
                  <SaveStatus tone="dirty">Unsaved changes</SaveStatus>
                ) : (
                  <SaveStatus tone="idle">No changes</SaveStatus>
                )
              ) : (
                <SaveStatus tone="idle">
                  <span data-tabular>{formatINR(totals.merchandiseTotal)}</span> · {items.length} {items.length === 1 ? "product" : "products"}
                </SaveStatus>
              )}
            </div>
            <button className="btn btn-primary shrink-0 px-6 xl:order-1 xl:w-full" disabled={pending} data-testid="cl-submit">
              {pending && <Loader2 size={17} className="animate-spin" aria-hidden />}
              {pending ? "Saving…" : mode === "create" ? "Create class list" : "Save class list"}
            </button>
          </div>
        </SaveBar>
      </aside>
    </form>
  );
}
