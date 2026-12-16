"use client";

import clsx from "clsx";
import { ArrowUpRight, ClipboardList, LayoutGrid, Package, ShoppingBag } from "lucide-react";
import { LayoutGroup, motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { InkWellMark } from "../logo";

type Counts = { lowStock: number; toPack: number };

const LINKS = [
  { href: "/admin", label: "Overview", icon: LayoutGrid, exact: true },
  { href: "/admin/products", label: "Products", icon: Package, badge: "lowStock" as const },
  { href: "/admin/class-lists", label: "Class lists", icon: ClipboardList },
  { href: "/admin/orders", label: "Orders", icon: ShoppingBag, badge: "toPack" as const },
];

const SPRING = { type: "spring", stiffness: 420, damping: 36, mass: 0.8 } as const;

function initials(name: string) {
  return name
    .replace(/\(.*?\)/g, "")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
}

function badgeLabel(kind: "lowStock" | "toPack", n: number) {
  return kind === "lowStock" ? `${n} low on stock` : `${n} to pack`;
}

export function AdminNav({ name, email, counts }: { name: string; email: string; counts: Counts }) {
  const pathname = usePathname();
  const reduce = useReducedMotion();
  const isActive = (l: (typeof LINKS)[number]) => (l.exact ? pathname === l.href : pathname.startsWith(l.href));
  const barRef = useRef<HTMLDivElement>(null);

  // Keep the active tab in view on phones.
  useEffect(() => {
    const bar = barRef.current;
    const el = bar?.querySelector<HTMLElement>("[aria-current='page']");
    if (!bar || !el) return;
    const target = el.offsetLeft - (bar.clientWidth - el.offsetWidth) / 2;
    bar.scrollTo({ left: Math.max(0, target), behavior: reduce ? "auto" : "smooth" });
  }, [pathname, reduce]);

  const displayName = name.replace(/\s*\(.*?\)\s*/g, " ").trim();

  return (
    <>
      {/* Phones and tablets: frosted tab bar under the global header. */}
      <div className="glass sticky top-[var(--hdr,72px)] z-30 border-b border-hair lg:hidden">
        <LayoutGroup id="admin-tabs">
          <nav aria-label="Admin" className="flex items-center">
            <div
              ref={barRef}
              className="no-scrollbar flex min-w-0 flex-1 items-center gap-1 overflow-x-auto px-4 py-2 [mask-image:linear-gradient(to_right,#000_calc(100%-28px),transparent)] sm:px-5"
            >
              {LINKS.map((l) => {
                const active = isActive(l);
                const n = l.badge ? counts[l.badge] : 0;
                return (
                  <Link
                    key={l.href}
                    href={l.href}
                    aria-current={active ? "page" : undefined}
                    className={clsx(
                      "relative flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[14px] font-medium transition-colors duration-200",
                      active ? "text-white" : "text-ink-2 hover:text-ink",
                    )}
                  >
                    {active && (
                      <motion.span layoutId="admin-tab-pill" transition={reduce ? { duration: 0 } : SPRING} className="absolute inset-0 rounded-full bg-ink" />
                    )}
                    <span className="relative">{l.label}</span>
                    {n > 0 && l.badge && (
                      <span
                        className={clsx(
                          "relative grid h-[18px] min-w-[18px] place-items-center rounded-full px-1 text-[11px] font-semibold",
                          active ? "bg-paper/20 text-white" : l.badge === "lowStock" ? "bg-warning/12 text-warning" : "bg-accent/10 text-accent-deep",
                        )}
                        data-tabular
                        aria-label={badgeLabel(l.badge, n)}
                      >
                        {n}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
            <Link href="/" className="mr-3 flex h-9 shrink-0 items-center gap-1 rounded-full pl-3 pr-2.5 text-[14px] font-medium text-link sm:mr-4">
              Store
              <ArrowUpRight size={15} strokeWidth={2} aria-hidden />
            </Link>
          </nav>
        </LayoutGroup>
      </div>

      {/* Desktop: slim frosted sidebar. */}
      <aside className="hidden lg:sticky lg:top-[var(--hdr,72px)] lg:block lg:h-[calc(100dvh-var(--hdr,72px))] lg:self-start lg:py-6">
        <div className="flex h-full flex-col rounded-[24px] bg-tile/75 p-3 shadow-[inset_0_0_0_1px_rgb(0_0_0/0.04)] backdrop-blur-2xl backdrop-saturate-150">
          <div className="flex items-center gap-2.5 px-2 pb-5 pt-1.5">
            <span className="grid h-9 w-9 place-items-center rounded-[10px] bg-accent text-accent-ink shadow-[0_1px_2px_rgb(0_0_0/0.2)]">
              <InkWellMark size={17} />
            </span>
            <span className="leading-tight">
              <span className="block text-[15px] font-semibold tracking-[-0.02em]">InkWell</span>
              <span className="block text-[12px] text-ink-2">Store admin</span>
            </span>
          </div>

          <LayoutGroup id="admin-side">
            <nav aria-label="Admin sections" className="flex flex-col gap-0.5">
              {LINKS.map((l) => {
                const active = isActive(l);
                const n = l.badge ? counts[l.badge] : 0;
                return (
                  <Link
                    key={l.href}
                    href={l.href}
                    aria-current={active ? "page" : undefined}
                    className={clsx(
                      "group relative flex h-10 items-center gap-3 rounded-[12px] px-2.5 text-[14px] font-medium transition-colors duration-200",
                      active ? "text-ink" : "text-ink/80 hover:bg-black/[0.04] hover:text-ink",
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId="admin-side-pill"
                        transition={reduce ? { duration: 0 } : SPRING}
                        className="absolute inset-0 rounded-[12px] bg-paper shadow-[0_1px_2px_rgb(0_0_0/0.06),0_0_0_0.5px_rgb(0_0_0/0.06),0_4px_12px_-4px_rgb(0_0_0/0.08)]"
                      />
                    )}
                    <l.icon
                      size={18}
                      strokeWidth={1.8}
                      aria-hidden
                      className={clsx("relative transition-colors", active ? "text-accent-deep" : "text-ink-2 group-hover:text-ink")}
                    />
                    <span className="relative">{l.label}</span>
                    {n > 0 && l.badge && (
                      <span
                        className={clsx(
                          "relative ml-auto grid h-5 min-w-5 place-items-center rounded-full px-1.5 text-[11px] font-semibold",
                          l.badge === "lowStock" ? "bg-warning/12 text-warning" : "bg-accent/10 text-accent-deep",
                        )}
                        data-tabular
                        title={badgeLabel(l.badge, n)}
                        aria-label={badgeLabel(l.badge, n)}
                      >
                        {n}
                      </span>
                    )}
                  </Link>
                );
              })}
            </nav>
          </LayoutGroup>

          <div className="mx-2.5 my-3 h-px bg-black/[0.07]" />
          <Link
            href="/"
            className="group flex h-10 items-center gap-3 rounded-[12px] px-2.5 text-[14px] font-medium text-ink/80 transition hover:bg-black/[0.04] hover:text-ink"
          >
            <ArrowUpRight
              size={18}
              strokeWidth={1.8}
              aria-hidden
              className="text-ink-2 transition group-hover:-translate-y-px group-hover:translate-x-px group-hover:text-ink"
            />
            View store
          </Link>

          <div className="mt-auto flex items-center gap-2.5 rounded-[14px] bg-paper/60 p-2.5 shadow-[inset_0_0_0_1px_rgb(0_0_0/0.04)]">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-gradient-to-br from-[#2b59ff] to-[#2b59ff] text-[12px] font-semibold text-white">
              {initials(name)}
            </span>
            <span className="min-w-0 leading-tight">
              <span className="block truncate text-[13px] font-medium">{displayName}</span>
              <span className="block truncate text-[12px] text-ink-2">{email}</span>
            </span>
          </div>
        </div>
      </aside>
    </>
  );
}
