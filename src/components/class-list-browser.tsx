"use client";

import clsx from "clsx";
import { Check, ChevronDown, Columns2, Eye, Minus, X } from "lucide-react";
import { AnimatePresence, motion, type Variants } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useMemo, useState, type CSSProperties, type ReactNode } from "react";
import { stockState } from "@/lib/catalog";
import { formatINR } from "@/lib/money";
import { priceCart, priceLine } from "@/lib/pricing";
import { isStream, STREAMS, type Stream } from "@/lib/streams";
import { AddClassListButton } from "./class-list-actions";
import { ProductImage } from "./product-image";
import { Sheet } from "./ui";

export type ClientClassList = {
  id: number;
  slug: string;
  name: string;
  gradeLabel: string;
  stream: string | null;
  description: string;
  imageUrl: string;
  items: { quantity: number; product: { id: number; slug: string; name: string; brand: string; price: number; stock: number; imageUrl: string } }[];
};

const EASE = [0.22, 1, 0.36, 1] as const;
const MAX_COMPARE = 3;

const gridIn: Variants = { hidden: {}, show: { transition: { staggerChildren: 0.08, delayChildren: 0.1 } } };
const cardIn: Variants = {
  hidden: { opacity: 0, y: 28 },
  show: { opacity: 1, y: 0, transition: { duration: 0.8, ease: EASE } },
};

function totalsOf(l: ClientClassList) {
  return priceCart(l.items.map((i) => ({ unitPrice: i.product.price, quantity: i.quantity })));
}

function shortItems(l: ClientClassList) {
  return l.items.filter((i) => i.product.stock < i.quantity);
}

export function GradePill({ children, className }: { children: string; className?: string }) {
  return <span className={clsx("inline-flex items-center rounded-full px-2.5 py-[3px] text-[12px] font-semibold", className ?? "bg-tile text-ink-2")}>{children}</span>;
}


/** Styled native select: keyboard, screen-reader and phone friendly by default. */
export function StreamSelect({ value, onChange, id = "stream" }: { value: Stream; onChange: (s: Stream) => void; id?: string }) {
  return (
    <div className="inline-flex items-center gap-3">
      <label htmlFor={id} className="text-[15px] font-medium text-ink-2">
        Stream
      </label>
      <div className="relative">
        <select
          id={id}
          value={value}
          onChange={(e) => isStream(e.target.value) && onChange(e.target.value)}
          className="h-11 appearance-none rounded-full bg-night py-0 pl-5 pr-11 text-[15px] font-medium text-white outline-none transition-colors hover:bg-night-2 focus-visible:shadow-[0_0_0_4px_rgb(232_74_39/0.3)]"
          data-testid="stream-select"
        >
          {STREAMS.map((s) => (
            <option key={s.value} value={s.value} className="bg-paper text-ink">
              {s.label}
            </option>
          ))}
        </select>
        <ChevronDown size={17} strokeWidth={2.2} className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-white/80" aria-hidden />
      </div>
    </div>
  );
}

export function ClassListBrowser({ lists, initialStream = "science" }: { lists: ClientClassList[]; initialStream?: Stream }) {
  const router = useRouter();
  const pathname = usePathname();
  const [stream, setStream] = useState<Stream>(initialStream);
  const school = lists.filter((l) => !l.stream);
  const college = lists.filter((l) => l.stream === stream);
  const chooseStream = (s: Stream) => {
    setStream(s);
    router.replace(`${pathname}?stream=${s}#college`, { scroll: false });
  };
  const [previewId, setPreviewId] = useState<number | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [compare, setCompare] = useState<number[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);

  const preview = lists.find((l) => l.id === previewId) ?? null;
  const selected = lists.filter((l) => compare.includes(l.id));

  const toggleCompare = (id: number) =>
    setCompare((c) => (c.includes(id) ? c.filter((x) => x !== id) : c.length >= MAX_COMPARE ? [...c.slice(1), id] : [...c, id]));

  const renderFeatured = (items: ClientClassList[]) => (
    <motion.div key={stream} className="space-y-6" variants={gridIn} initial="hidden" animate="show" data-testid="college-list-grid">
      {items.map((l, idx) => {
        const t = totalsOf(l);
        const short = shortItems(l).length;
        const chosen = compare.includes(l.id);
        return (
          <motion.article
            key={l.id}
            variants={cardIn}
            className={clsx("group grid overflow-hidden rounded-[34px] bg-paper p-2.5 shadow-[inset_0_0_0_1px_var(--color-hair)] transition-shadow duration-300 hover:shadow-[var(--shadow-lift)] lg:grid-cols-[1.15fr_1fr]", chosen && "shadow-[0_0_0_2px_var(--color-accent)]")}
            data-testid="college-kit-card"
          >
            <Link href={`/class-lists/${l.slug}`} className="relative block aspect-[4/3] overflow-hidden rounded-[26px] bg-tile lg:aspect-auto lg:min-h-[420px]" aria-label={l.name}>
              <Image
                src={l.imageUrl}
                alt={`Items in the ${l.name}`}
                fill
                priority={idx === 0}
                sizes="(min-width: 1024px) 640px, 100vw"
                className="object-contain p-4 transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03] sm:p-8"
              />
            </Link>
            <div className="flex flex-col p-5 sm:p-8">
              <GradePill className="w-fit bg-night font-mono !font-normal text-canvas">{l.gradeLabel}</GradePill>
              <h3 className="t-title mt-3">
                <Link href={`/class-lists/${l.slug}`} className="hover:text-ink/75">
                  {l.name}
                </Link>
              </h3>
              <p className="mt-2 text-[15px] leading-[1.5] text-ink-2 sm:text-[16px]">{l.description}</p>
              <ul className="mt-5 flex flex-wrap gap-2" aria-label={`What's in the ${l.name}`}>
                {l.items.slice(0, 7).map((i) => (
                  <li key={i.product.id} title={`${i.quantity} × ${i.product.brand} ${i.product.name}`} className="relative h-12 w-12 overflow-hidden rounded-[12px] bg-paper shadow-[inset_0_0_0_1px_var(--color-hair)]">
                    <ProductImage src={i.product.imageUrl} alt={`${i.product.brand} ${i.product.name}`} sizes="48px" />
                  </li>
                ))}
                {l.items.length > 7 && (
                  <li className="grid h-12 w-12 place-items-center rounded-[12px] bg-paper text-[13px] font-semibold text-ink-2 shadow-[inset_0_0_0_1px_var(--color-hair)]">+{l.items.length - 7}</li>
                )}
              </ul>
              <div className="mt-6" data-tabular>
                <p className="text-[26px] font-semibold tracking-[-0.025em]">{formatINR(t.merchandiseTotal)}</p>
                <p className="mt-0.5 text-[14px] text-ink-2">
                  {l.items.length} products · {t.itemCount} pieces
                  {t.bulkDiscount > 0 && <span className="font-medium text-success"> · saves {formatINR(t.bulkDiscount)}</span>}
                </p>
                {short > 0 && <p className="mt-0.5 text-[14px] text-warning">{short} item{short > 1 ? "s" : ""} short on stock</p>}
              </div>
              <div className="mt-auto flex flex-wrap gap-2.5 pt-7">
                <AddClassListButton classListId={l.id} className="min-w-[220px] flex-1" />
                <button
                  type="button"
                  className="btn btn-light min-h-11 !px-4 !text-[15px]"
                  onClick={() => {
                    setPreviewId(l.id);
                    setPreviewOpen(true);
                  }}
                >
                  <Eye size={16} aria-hidden /> Preview
                </button>
                <button type="button" className={clsx("btn min-h-11 !px-4 !text-[15px]", chosen ? "bg-accent/10 text-accent-deep" : "btn-light")} aria-pressed={chosen} onClick={() => toggleCompare(l.id)}>
                  {chosen ? <Check size={16} aria-hidden /> : <Columns2 size={16} aria-hidden />} Compare
                </button>
              </div>
            </div>
          </motion.article>
        );
      })}
    </motion.div>
  );

  const renderGrid = (items: ClientClassList[], testId: string, key: string) => (
      <motion.div
        key={key}
        className="grid gap-x-5 gap-y-14 sm:grid-cols-2 xl:grid-cols-4"
        variants={gridIn}
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, margin: "0px 0px -60px 0px" }}
        data-testid={testId}
      >
        {items.map((l, idx) => {
          const t = totalsOf(l);
          const short = shortItems(l).length;
          const chosen = compare.includes(l.id);
          return (
            <motion.article key={l.id} variants={cardIn} className="group flex flex-col" data-testid="class-list-card">
              <div className="relative">
                <Link
                  href={`/class-lists/${l.slug}`}
                  className={clsx(
                    "relative block aspect-[4/3] overflow-hidden rounded-[28px] bg-tile transition-shadow duration-300",
                    chosen && "shadow-[0_0_0_2px_var(--color-accent)]",
                  )}
                  aria-label={l.name}
                >
                  <Image
                    src={l.imageUrl}
                    alt={`Items in the ${l.name}`}
                    fill
                    priority={idx < 2}
                    sizes="(min-width: 1280px) 300px, (min-width: 640px) 50vw, 100vw"
                    className="object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]"
                  />
                </Link>
                <GradePill className="pointer-events-none absolute left-4 top-4 bg-night/85 font-mono !font-normal text-canvas backdrop-blur-xl">{l.gradeLabel}</GradePill>
                <AnimatePresence>
                  {chosen && (
                    <motion.span
                      className="pointer-events-none absolute right-4 top-4 grid h-7 w-7 place-items-center rounded-full bg-accent text-accent-ink shadow-[0_4px_12px_rgb(232_74_39/0.35)]"
                      initial={{ scale: 0.4, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 0.4, opacity: 0 }}
                      transition={{ type: "spring", stiffness: 500, damping: 28 }}
                    >
                      <Check size={15} strokeWidth={3} />
                    </motion.span>
                  )}
                </AnimatePresence>
              </div>

              <div className="flex flex-1 flex-col px-1 pt-5">
                <h3 className="text-[22px] font-semibold leading-[1.15] tracking-[-0.022em]">
                  <Link href={`/class-lists/${l.slug}`} className="hover:text-ink/75">
                    {l.name}
                  </Link>
                </h3>
                <p className="mt-2 line-clamp-2 text-[15px] leading-[1.45] text-ink-2">{l.description}</p>
                <div className="mt-4" data-tabular>
                  <p className="text-[21px] font-semibold tracking-[-0.02em]">{formatINR(t.merchandiseTotal)}</p>
                  <p className="mt-0.5 text-[14px] text-ink-2">
                    {l.items.length} products · {t.itemCount} pieces
                  </p>
                  {t.bulkDiscount > 0 && <p className="mt-0.5 text-[14px] font-medium text-success">Saves {formatINR(t.bulkDiscount)} with bulk pricing</p>}
                  {short > 0 && (
                    <p className="mt-0.5 text-[14px] text-warning">
                      {short} item{short > 1 ? "s" : ""} short on stock
                    </p>
                  )}
                </div>
                <div className="mt-auto space-y-2.5 pt-6">
                  <AddClassListButton classListId={l.id} className="w-full" />
                  <div className="flex gap-2.5">
                    <button
                      type="button"
                      className="btn btn-secondary min-h-11 flex-1 !px-3 !text-[15px]"
                      onClick={() => {
                        setPreviewId(l.id);
                        setPreviewOpen(true);
                      }}
                      data-testid="preview-class-list"
                    >
                      <Eye size={16} aria-hidden /> Preview
                    </button>
                    <label
                      className={clsx(
                        "inline-flex min-h-11 flex-1 cursor-pointer select-none items-center justify-center gap-2 rounded-full px-3 text-[15px] font-medium transition-colors duration-200",
                        chosen ? "bg-accent/10 text-accent-deep" : "bg-tile text-ink hover:bg-tile-2",
                      )}
                    >
                      <span className="relative grid h-[18px] w-[18px] place-items-center">
                        <input
                          type="checkbox"
                          className="peer absolute inset-0 m-0 cursor-pointer appearance-none rounded-full border-[1.5px] border-ink-3 bg-paper transition-colors checked:border-accent checked:bg-accent"
                          checked={chosen}
                          onChange={() => toggleCompare(l.id)}
                          aria-label={`Compare ${l.name}`}
                          data-testid="compare-toggle"
                        />
                        <Check size={12} strokeWidth={3.2} className="pointer-events-none relative text-white opacity-0 transition-opacity peer-checked:opacity-100" aria-hidden />
                      </span>
                      Compare
                    </label>
                  </div>
                </div>
              </div>
            </motion.article>
          );
        })}
      </motion.div>
  );


  return (
    <>
      <section aria-labelledby="school-kits" className="scroll-mt-24">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 id="school-kits" className="t-title">
              School kits
            </h2>
            <p className="mt-1.5 text-[16px] text-ink-2">Class 5, Class 8 and Class 10 board exams.</p>
          </div>
        </div>
        {renderGrid(school, "class-list-grid", "school")}
      </section>

      <section id="college" aria-labelledby="college-kits" className="mt-20 scroll-mt-24 border-t border-hair pt-14 sm:mt-24">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
          <div className="max-w-[40rem]">
            <h2 id="college-kits" className="t-title">
              College kits
            </h2>
            <p className="mt-1.5 text-[16px] text-ink-2">Pick your stream and we&apos;ll show the kit built for it, from calculators allowed in university exams to accounts registers and drawing books.</p>
          </div>
          <StreamSelect value={stream} onChange={chooseStream} />
        </div>
        {college.length ? (
          renderFeatured(college)
        ) : (
          <p className="rounded-[24px] bg-tile p-8 text-center text-ink-2">No kits for this stream yet.</p>
        )}
      </section>

      {/* Leave room so the floating bar never covers the last row of buttons. */}
      <div aria-hidden className={clsx("transition-[height] duration-300", compare.length ? "h-24" : "h-0")} />

      <AnimatePresence>
        {compare.length > 0 && (
          <motion.div
            className="pointer-events-none fixed inset-x-0 z-40 flex justify-center px-3"
            style={{ bottom: "calc(env(safe-area-inset-bottom) + 16px)" }}
            initial={{ y: 110, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 110, opacity: 0 }}
            transition={{ type: "spring", stiffness: 380, damping: 36 }}
          >
            <div className="glass-strong pointer-events-auto flex max-w-full items-center !bg-paper/90 gap-1.5 rounded-full p-1.5 pl-2 shadow-float ring-1 ring-black/[0.06] sm:gap-2 sm:p-2 sm:pl-2.5">
              <div className="flex shrink-0 -space-x-3">
                <AnimatePresence initial={false}>
                  {selected.map((l) => (
                    <motion.span
                      key={l.id}
                      layout
                      initial={{ scale: 0.5, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 0.5, opacity: 0 }}
                      className="relative h-10 w-10 overflow-hidden rounded-full bg-tile ring-2 ring-white"
                    >
                      <Image src={l.imageUrl} alt="" fill sizes="40px" className="object-cover" />
                    </motion.span>
                  ))}
                </AnimatePresence>
              </div>
              <div className="min-w-0 px-1.5 leading-tight sm:px-2">
                <p className="text-[14px] font-semibold" data-tabular>
                  {compare.length} selected
                </p>
                <p className="hidden text-[12px] text-ink-2 sm:block">{compare.length < 2 ? "Pick one more to compare" : `Up to ${MAX_COMPARE} lists`}</p>
              </div>
              <button
                type="button"
                className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-ink-2 transition hover:bg-black/[0.05] hover:text-ink"
                onClick={() => setCompare([])}
                aria-label="Clear comparison"
              >
                <X size={18} strokeWidth={2.2} />
              </button>
              <button
                type="button"
                className="btn btn-primary min-h-11 shrink-0 !px-5 !text-[15px]"
                disabled={compare.length < 2}
                onClick={() => setCompareOpen(true)}
                data-testid="open-compare"
              >
                <Columns2 size={16} aria-hidden /> Compare
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <Sheet
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        title={preview ? preview.name : ""}
        width="max-w-[480px]"
        testId="class-list-preview"
        footer={preview ? <PreviewFooter list={preview} /> : undefined}
      >
        {preview && <PreviewBody list={preview} />}
      </Sheet>

      <Sheet open={compareOpen} onClose={() => setCompareOpen(false)} title="Compare class lists" width="max-w-[1000px]" testId="class-list-compare">
        <CompareTable lists={selected} />
      </Sheet>
    </>
  );
}

/** Stock state for one list line, accounting for the quantity the list needs. */
export function ItemStock({ stock, quantity, className }: { stock: number; quantity: number; className?: string }) {
  const short = stock < quantity;
  const s = stockState(stock);
  const tone = short ? (stock <= 0 ? "out" : "short") : s.tone;
  const label = short ? (stock <= 0 ? "Out of stock" : `Only ${stock} left, needs ${quantity}`) : s.label;
  return (
    <span
      className={clsx(
        "inline-flex items-center gap-1.5 text-[13px] font-medium",
        tone === "ok" && "text-success",
        (tone === "low" || tone === "short") && "text-warning",
        tone === "out" && "text-danger",
        className,
      )}
    >
      <span aria-hidden className="h-[6px] w-[6px] rounded-full bg-current" />
      {label}
    </span>
  );
}

export function PreviewBody({ list }: { list: ClientClassList }) {
  const t = totalsOf(list);
  const short = shortItems(list).length;
  return (
    <div className="px-6 pb-6">
      <div className="relative aspect-[2/1] overflow-hidden rounded-[20px] bg-tile sm:aspect-[16/10]">
        <Image src={list.imageUrl} alt={`Items in the ${list.name}`} fill sizes="440px" className="object-contain p-2" priority />
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1">
        <GradePill>{list.gradeLabel}</GradePill>
        <span className="text-[14px] text-ink-2" data-tabular>
          {list.items.length} products · {t.itemCount} pieces
        </span>
      </div>
      <p className="mt-3 text-[15px] leading-[1.5] text-ink-2">{list.description}</p>
      {short > 0 && (
        <p className="mt-4 rounded-[14px] bg-warning/[0.08] px-4 py-3 text-[14px] leading-snug text-warning">
          {short} item{short > 1 ? "s are" : " is"} short on stock. Everything else will still be added, and we&apos;ll list what was skipped.
        </p>
      )}
      <h3 className="mt-7 text-[17px] font-semibold tracking-[-0.016em]">What&apos;s included</h3>
      <ul className="mt-1 divide-y divide-hair">
        {list.items.map((i, idx) => {
          const p = priceLine(i.product.price, i.quantity);
          return (
            <motion.li
              key={i.product.id}
              className="flex items-center gap-3.5 py-3"
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5, ease: EASE, delay: 0.12 + idx * 0.035 }}
            >
              <Link href={`/products/${i.product.slug}`} className="relative h-14 w-14 shrink-0 overflow-hidden rounded-[14px] bg-tile" aria-label={i.product.name}>
                <ProductImage src={i.product.imageUrl} alt="" sizes="56px" className="mix-blend-multiply" />
              </Link>
              <div className="min-w-0 flex-1">
                <p className="text-[12px] leading-tight text-ink-3">{i.product.brand}</p>
                <Link href={`/products/${i.product.slug}`} className="line-clamp-1 text-[15px] font-medium leading-snug hover:underline">
                  {i.product.name}
                </Link>
                <ItemStock stock={i.product.stock} quantity={i.quantity} className="mt-0.5" />
              </div>
              <div className="shrink-0 text-right leading-tight" data-tabular>
                <p className="text-[15px] font-semibold">{formatINR(p.total)}</p>
                <p className="mt-0.5 text-[12px] text-ink-3">
                  {i.quantity} × {formatINR(i.product.price)}
                </p>
                {p.bulkApplied && <p className="mt-0.5 text-[12px] font-medium text-success">10% bulk</p>}
              </div>
            </motion.li>
          );
        })}
      </ul>
    </div>
  );
}

function PreviewFooter({ list }: { list: ClientClassList }) {
  const t = totalsOf(list);
  return (
    <div className="space-y-3 pb-[env(safe-area-inset-bottom)]">
      <div className="flex items-end justify-between gap-4" data-tabular>
        <div className="leading-tight">
          <p className="text-[14px] text-ink-2">Total · {t.itemCount} pieces</p>
          {t.bulkDiscount > 0 && <p className="mt-0.5 text-[13px] font-medium text-success">Includes {formatINR(t.bulkDiscount)} bulk savings</p>}
        </div>
        <p className="text-[24px] font-semibold leading-none tracking-[-0.02em]">{formatINR(t.merchandiseTotal)}</p>
      </div>
      <AddClassListButton classListId={list.id} className="btn-lg w-full" />
      <Link href={`/class-lists/${list.slug}`} className="link link-chevron flex w-full justify-center py-1 text-[15px]">
        View the full list
      </Link>
    </div>
  );
}

const rowGrid = "grid grid-cols-[repeat(var(--n),minmax(0,1fr))] gap-x-3 md:grid-cols-[minmax(0,1.35fr)_repeat(var(--n),minmax(0,1fr))] md:gap-x-5";

function CompareRow({ label, sub, children, className }: { label: string; sub?: string; children: ReactNode; className?: string }) {
  return (
    <div className={clsx(rowGrid, "items-center border-b border-hair py-3.5", className)}>
      <div className="col-span-full pb-1.5 md:col-span-1 md:pb-0">
        <p className="text-[14px] font-medium leading-snug md:text-[15px]">{label}</p>
        {sub && <p className="text-[12px] leading-snug text-ink-3 md:text-[13px]" data-tabular>{sub}</p>}
      </div>
      {children}
    </div>
  );
}

function CompareTable({ lists }: { lists: ClientClassList[] }) {
  const allProducts = useMemo(() => {
    const m = new Map<number, ClientClassList["items"][number]["product"]>();
    for (const l of lists) for (const i of l.items) m.set(i.product.id, i.product);
    // Items every list shares first, then by name.
    const shared = (id: number) => lists.filter((l) => l.items.some((i) => i.product.id === id)).length;
    return Array.from(m.values()).sort((a, b) => shared(b.id) - shared(a.id) || a.name.localeCompare(b.name));
  }, [lists]);
  const totals = lists.map(totalsOf);
  const style = { "--n": String(Math.max(1, lists.length)) } as CSSProperties;

  return (
    <div className="px-4 pb-8 sm:px-6" style={style} data-tabular>
      {/* Images */}
      <div className={clsx(rowGrid, "pt-1")}>
        <div className="hidden md:block" />
        {lists.map((l) => (
          <Link key={l.id} href={`/class-lists/${l.slug}`} className="relative block aspect-[4/3] overflow-hidden rounded-[16px] bg-tile">
            <Image src={l.imageUrl} alt={`Items in the ${l.name}`} fill sizes="(min-width: 768px) 220px, 30vw" className="object-cover" />
          </Link>
        ))}
      </div>

      {/* Sticky names */}
      <div className="sticky top-0 z-10 -mx-4 border-b border-hair bg-paper/90 px-4 pb-3 pt-3 backdrop-blur-xl backdrop-saturate-150 sm:-mx-6 sm:px-6">
        <div className={rowGrid}>
          <div className="hidden md:block" />
          {lists.map((l, i) => (
            <div key={l.id} className="min-w-0">
              <span className="hidden sm:block">
                <GradePill>{l.gradeLabel}</GradePill>
              </span>
              <p className="line-clamp-2 text-[14px] font-semibold leading-tight tracking-[-0.016em] sm:mt-1.5 sm:line-clamp-none sm:text-[17px]">{l.name}</p>
              <p className="mt-0.5 text-[13px] text-ink-2 sm:text-[15px]">{formatINR(totals[i].merchandiseTotal)}</p>
            </div>
          ))}
        </div>
      </div>

      <h3 className="mt-7 text-[19px] font-semibold tracking-[-0.018em]">Overview</h3>
      <div className="mt-1">
        <CompareRow label="Total">
          {lists.map((l, i) => (
            <p key={l.id} className="text-[17px] font-semibold">
              {formatINR(totals[i].merchandiseTotal)}
            </p>
          ))}
        </CompareRow>
        <CompareRow label="Bulk savings">
          {lists.map((l, i) =>
            totals[i].bulkDiscount > 0 ? (
              <p key={l.id} className="text-[15px] font-medium text-success">
                {formatINR(totals[i].bulkDiscount)}
              </p>
            ) : (
              <Dash key={l.id} />
            ),
          )}
        </CompareRow>
        <CompareRow label="Products">
          {lists.map((l) => (
            <p key={l.id} className="text-[15px]">
              {l.items.length}
            </p>
          ))}
        </CompareRow>
        <CompareRow label="Pieces">
          {lists.map((l, i) => (
            <p key={l.id} className="text-[15px]">
              {totals[i].itemCount}
            </p>
          ))}
        </CompareRow>
        <CompareRow label="Short on stock">
          {lists.map((l) => {
            const n = shortItems(l).length;
            return n ? (
              <p key={l.id} className="text-[15px] text-warning">
                {n} item{n > 1 ? "s" : ""}
              </p>
            ) : (
              <p key={l.id} className="inline-flex items-center gap-1 text-[15px] text-success">
                <Check size={15} strokeWidth={2.6} aria-hidden /> None
              </p>
            );
          })}
        </CompareRow>
      </div>

      <h3 className="mt-9 text-[19px] font-semibold tracking-[-0.018em]">What&apos;s included</h3>
      <div className="mt-1">
        {allProducts.map((p) => (
          <CompareRow key={p.id} label={p.name} sub={`${p.brand} · ${formatINR(p.price)}`}>
            {lists.map((l) => {
              const it = l.items.find((i) => i.product.id === p.id);
              return it ? (
                <p key={l.id} className="inline-flex items-center gap-1.5 text-[15px] font-medium">
                  <span className="grid h-5 w-5 place-items-center rounded-full bg-success/[0.12] text-success">
                    <Check size={12} strokeWidth={3} aria-hidden />
                  </span>
                  <span>
                    <span className="sr-only">Included, quantity </span>× {it.quantity}
                  </span>
                </p>
              ) : (
                <Dash key={l.id} />
              );
            })}
          </CompareRow>
        ))}
      </div>

      <div className={clsx(rowGrid, "pt-6")}>
        <div className="hidden md:block" />
        {lists.map((l) => (
          <AddClassListButton key={l.id} classListId={l.id} label="Add list" className="btn-sm w-full !px-2" />
        ))}
      </div>
    </div>
  );
}

function Dash() {
  return (
    <span className="text-ink-3">
      <Minus size={16} aria-hidden />
      <span className="sr-only">Not included</span>
    </span>
  );
}
