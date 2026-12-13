import clsx from "clsx";
import Link from "next/link";
import type { ReactNode } from "react";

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
}: {
  title: ReactNode;
  lead?: ReactNode;
  href?: string;
  linkLabel?: string;
  className?: string;
  center?: boolean;
}) {
  return (
    <div className={clsx("flex flex-wrap items-end justify-between gap-x-8 gap-y-3", center && "flex-col items-center text-center", className)}>
      <div className={clsx(center ? "max-w-3xl" : "max-w-2xl")}>
        <h2 className="t-headline">{title}</h2>
        {lead && <p className="t-lead mt-3">{lead}</p>}
      </div>
      {href && linkLabel && (
        <Link href={href} className="link link-chevron text-[17px]">
          {linkLabel}
        </Link>
      )}
    </div>
  );
}
