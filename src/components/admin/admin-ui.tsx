import clsx from "clsx";
import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import type { OrderStatus } from "@/db/schema";

/** Admin page title row: optional back link, title, one-line meta, actions on the right. */
export function PageHeader({
  title,
  description,
  actions,
  back,
}: {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  back?: { href: string; label: string };
}) {
  return (
    <header className="mb-6 sm:mb-8">
      {back && (
        <Link
          href={back.href}
          className="-ml-1 mb-3 inline-flex items-center gap-0.5 rounded-full py-1 pl-0.5 pr-2.5 text-[14px] text-ink-2 transition hover:bg-tile hover:text-ink"
        >
          <ChevronLeft size={17} strokeWidth={2} aria-hidden />
          {back.label}
        </Link>
      )}
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <div className="min-w-0">
          <h1 className="text-[28px] font-semibold leading-[1.14] tracking-[-0.028em] sm:text-[34px]">{title}</h1>
          {description && <div className="mt-1.5 text-[15px] leading-snug text-ink-2">{description}</div>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </header>
  );
}

/** White hairline card with an optional header row. */
export function Panel({
  title,
  description,
  action,
  children,
  className,
  bodyClassName,
  id,
}: {
  title?: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
  id?: string;
}) {
  return (
    <section id={id} className={clsx("card", className)}>
      {(title || action) && (
        <div className="flex items-start justify-between gap-4 px-5 pt-5 sm:px-6">
          <div className="min-w-0">
            {title && <h2 className="text-[17px] font-semibold leading-tight tracking-[-0.018em]">{title}</h2>}
            {description && <p className="mt-1 text-[13px] leading-snug text-ink-2">{description}</p>}
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </div>
      )}
      <div className={clsx(bodyClassName ?? "px-5 pb-5 pt-4 sm:px-6 sm:pb-6")}>{children}</div>
    </section>
  );
}

export function PanelLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="link link-chevron text-[14px]">
      {children}
    </Link>
  );
}

export type DotTone = "success" | "warning" | "danger" | "neutral" | "accent" | "indigo";

export const DOT_CLASS: Record<DotTone, string> = {
  success: "bg-success",
  warning: "bg-warning",
  danger: "bg-danger",
  neutral: "bg-ink-3/60",
  accent: "bg-accent",
  indigo: "bg-[#5e5ce6]",
};

export function StatusDot({ tone, className }: { tone: DotTone; className?: string }) {
  return <span aria-hidden className={clsx("inline-block h-[7px] w-[7px] shrink-0 rounded-full", DOT_CLASS[tone], className)} />;
}

/** One colour per order state, used for the select's dot and the filter chips. */
export const ORDER_TONE: Record<OrderStatus, DotTone> = {
  placed: "warning",
  packed: "indigo",
  shipped: "accent",
  delivered: "success",
  cancelled: "neutral",
};

export function EmptyState({ icon, title, children, className }: { icon?: ReactNode; title: ReactNode; children?: ReactNode; className?: string }) {
  return (
    <div className={clsx("flex flex-col items-center px-6 py-14 text-center", className)}>
      {icon && <span className="mb-4 grid h-12 w-12 place-items-center rounded-full bg-tile text-ink-2">{icon}</span>}
      <p className="text-[17px] font-semibold tracking-[-0.018em]">{title}</p>
      {children && <div className="mt-1.5 max-w-sm text-[14px] text-ink-2">{children}</div>}
    </div>
  );
}

/** Square product thumbnail tile (images are transparent renders, so they sit on bg-tile). */
export function ThumbTile({ children, size = 44, className }: { children: ReactNode; size?: number; className?: string }) {
  return (
    <span
      className={clsx("relative block shrink-0 overflow-hidden rounded-[12px] bg-tile", className)}
      style={{ width: size, height: size }}
    >
      {children}
    </span>
  );
}
