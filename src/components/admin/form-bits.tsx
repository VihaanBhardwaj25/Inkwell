"use client";

import clsx from "clsx";
import { AlertCircle, Check, CheckCircle2, Search } from "lucide-react";
import Image from "next/image";
import { useMemo, useState, type ReactNode } from "react";

/** A titled card that groups related fields. */
export function FormSection({
  title,
  description,
  action,
  children,
  className,
}: {
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={clsx("rounded-[20px] bg-paper p-5 ring-1 ring-black/[0.08] sm:p-6", className)}>
      <div className="mb-5 flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h2 className="text-[17px] font-semibold leading-tight tracking-[-0.018em]">{title}</h2>
          {description && <p className="mt-1 text-[13px] leading-snug text-ink-2">{description}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

export function FieldError({ children, id }: { children?: ReactNode; id?: string }) {
  if (!children) return null;
  return (
    <p id={id} className="mt-2 flex items-start gap-1.5 text-[13px] font-medium leading-snug text-danger" role="alert">
      <AlertCircle size={14} strokeWidth={2.2} className="mt-[2px] shrink-0" aria-hidden />
      {children}
    </p>
  );
}

export function FieldHint({ children }: { children?: ReactNode }) {
  if (!children) return null;
  return <p className="mt-2 text-[13px] leading-snug text-ink-3">{children}</p>;
}

/** Label + control + inline error (or hint). */
export function Field({
  label,
  htmlFor,
  error,
  hint,
  className,
  children,
  labelAside,
}: {
  label: ReactNode;
  htmlFor?: string;
  error?: string;
  hint?: ReactNode;
  className?: string;
  children: ReactNode;
  labelAside?: ReactNode;
}) {
  return (
    <div className={className}>
      <div className="flex items-baseline justify-between gap-3">
        <label className="label" htmlFor={htmlFor}>
          {label}
        </label>
        {labelAside && <span className="mb-[0.45rem] text-[12px] text-ink-3">{labelAside}</span>}
      </div>
      {children}
      {error ? <FieldError id={htmlFor ? `${htmlFor}-error` : undefined}>{error}</FieldError> : <FieldHint>{hint}</FieldHint>}
    </div>
  );
}

/** iOS-style switch built on a real checkbox, so forms and tests see a normal input. */
export function Switch({
  name,
  checked,
  onChange,
  label,
  description,
}: {
  name: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  label: ReactNode;
  description?: ReactNode;
}) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-5">
      <span className="min-w-0">
        <span className="block text-[15px] font-medium">{label}</span>
        {description && <span className="mt-0.5 block text-[13px] leading-snug text-ink-2">{description}</span>}
      </span>
      <span className="relative inline-flex shrink-0">
        <input
          type="checkbox"
          name={name}
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          className="peer h-[30px] w-[50px] cursor-pointer appearance-none rounded-full bg-black/[0.12] transition-colors duration-300 checked:bg-success focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent/25"
        />
        <span
          aria-hidden
          className="pointer-events-none absolute left-[2px] top-[2px] h-[26px] w-[26px] rounded-full bg-paper shadow-[0_2px_6px_rgb(0_0_0/0.18),0_0_0_0.5px_rgb(0_0_0/0.04)] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] peer-checked:translate-x-[20px]"
        />
      </span>
    </label>
  );
}

function prettyName(path: string) {
  return (path.split("/").pop() ?? path).replace(/\.\w+$/, "").replace(/-/g, " ");
}

/** Grid of studio renders on tiles. Buttons are named "Use <filename>". */
export function ImagePicker({
  images,
  value,
  onPick,
  label = "Studio renders",
  invalid,
}: {
  images: string[];
  value: string;
  onPick: (src: string) => void;
  label?: string;
  invalid?: boolean;
}) {
  const [filter, setFilter] = useState("");
  const shown = useMemo(() => {
    const t = filter.trim().toLowerCase();
    return t ? images.filter((g) => prettyName(g).includes(t)) : images;
  }, [filter, images]);

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <p className="text-[14px] font-medium">
          {label}{" "}
          <span className="font-normal text-ink-3" data-tabular>
            {images.length}
          </span>
        </p>
        <label className="relative w-full sm:w-56">
          <span className="sr-only">Filter {label.toLowerCase()}</span>
          <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-3" aria-hidden />
          <input
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && e.preventDefault()}
            placeholder="Filter, e.g. pencil"
            className="h-9 w-full rounded-full bg-tile pl-8 pr-3 text-[14px] outline-none transition placeholder:text-ink-3 focus:bg-paper focus:shadow-[0_0_0_1px_var(--color-accent),0_0_0_4px_rgb(232_74_39/0.16)]"
          />
        </label>
      </div>
      <div
        className={clsx(
          "no-scrollbar -m-1 grid max-h-[316px] grid-cols-4 gap-2 overflow-y-auto overscroll-contain p-1 sm:grid-cols-6 sm:gap-2.5 2xl:grid-cols-7",
          invalid && "rounded-[16px] ring-2 ring-danger/40",
        )}
      >
        {shown.map((g) => {
          const on = value === g;
          return (
            <button
              key={g}
              type="button"
              onClick={() => onPick(g)}
              title={prettyName(g)}
              aria-pressed={on}
              className={clsx(
                "group relative aspect-square overflow-hidden rounded-[14px] bg-tile outline-none transition duration-300 focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2",
                on ? "ring-2 ring-accent ring-offset-2" : "hover:bg-tile-2",
              )}
              aria-label={`Use ${g.split("/").pop()}`}
            >
              <Image
                src={g}
                alt=""
                fill
                sizes="96px"
                className="object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.06]"
              />
              {on && (
                <span className="absolute right-1.5 top-1.5 grid h-5 w-5 place-items-center rounded-full bg-accent text-accent-ink shadow-[0_1px_4px_rgb(0_0_0/0.25)]">
                  <Check size={12} strokeWidth={3} />
                </span>
              )}
            </button>
          );
        })}
        {shown.length === 0 && <p className="col-span-full py-8 text-center text-[14px] text-ink-2">No renders match “{filter}”.</p>}
      </div>
    </div>
  );
}

/** Save state shown next to the primary button. */
export function SaveStatus({ tone, children }: { tone: "saved" | "dirty" | "idle"; children: ReactNode }) {
  return (
    <p
      className={clsx(
        "flex min-w-0 items-center gap-1.5 text-[13px] font-medium",
        tone === "saved" ? "text-success" : tone === "dirty" ? "text-warning" : "text-ink-3",
      )}
      aria-live="polite"
    >
      {tone === "saved" ? (
        <CheckCircle2 size={15} className="shrink-0" aria-hidden />
      ) : (
        <span aria-hidden className={clsx("h-[7px] w-[7px] shrink-0 rounded-full", tone === "dirty" ? "bg-warning" : "bg-ink-3/50")} />
      )}
      <span className="truncate">{children}</span>
    </p>
  );
}

/**
 * Actions panel: a floating frosted bar pinned to the bottom of the screen on phones/tablets,
 * a plain card in the sticky side column on wide screens.
 */
export function SaveBar({ children }: { children: ReactNode }) {
  return (
    <div className="glass-strong fixed inset-x-2 bottom-2 z-40 rounded-[22px] p-3 shadow-[0_12px_40px_-8px_rgb(0_0_0/0.25),0_0_0_0.5px_rgb(0_0_0/0.08)] sm:inset-x-4 sm:bottom-4 lg:left-[304px] lg:right-6 xl:static xl:rounded-[20px] xl:bg-paper xl:p-5 xl:shadow-none xl:ring-1 xl:ring-black/[0.08] xl:backdrop-blur-none">
      {children}
    </div>
  );
}
