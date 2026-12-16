import clsx from "clsx";
import Link from "next/link";
import type { ReactNode } from "react";
import { MaskReveal } from "./motion";

export function Container({ children, className, wide }: { children: ReactNode; className?: string; wide?: boolean }) {
  return <div className={clsx("mx-auto w-full px-5 sm:px-6", wide ? "max-w-[1440px]" : "max-w-[1240px]", className)}>{children}</div>;
}

export function SectionHead({
  title,
  lead,
  href,
  linkLabel,
  className,
  center,
  dark,
}: {
  title: ReactNode;
  lead?: ReactNode;
  href?: string;
  linkLabel?: string;
  className?: string;
  center?: boolean;
  dark?: boolean;
}) {
  return (
    <div className={clsx("flex flex-wrap items-end justify-between gap-x-8 gap-y-4", center && "flex-col items-center text-center", className)}>
      <div className={clsx(center ? "max-w-3xl" : "max-w-[46rem]")}>
        <h2 className="t-display">
          <MaskReveal>{title}</MaskReveal>
        </h2>
        {lead && <p className={clsx("t-lead mt-4 max-w-[38rem]", dark && "!text-canvas/70", center && "mx-auto")}>{lead}</p>}
      </div>
      {href && linkLabel && (
        <Link
          href={href}
          className={clsx(
            "group inline-flex items-center gap-2 rounded-full py-2.5 pl-5 pr-2 text-[15px] font-semibold transition-colors",
            dark ? "bg-canvas/10 text-canvas hover:bg-canvas/15" : "bg-paper text-ink shadow-[inset_0_0_0_1px_var(--color-hair)] hover:shadow-[inset_0_0_0_1px_var(--color-hair-strong)]",
          )}
          data-magnetic
        >
          {linkLabel}
          <span className="grid h-7 w-7 place-items-center rounded-full bg-accent text-accent-ink transition-transform duration-300 group-hover:-rotate-45">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </span>
        </Link>
      )}
    </div>
  );
}
