"use client";

import clsx from "clsx";
import { ClipboardList, LayoutDashboard, Package, ShoppingCart } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard, exact: true },
  { href: "/admin/products", label: "Products", icon: Package },
  { href: "/admin/class-lists", label: "Class lists", icon: ClipboardList },
  { href: "/admin/orders", label: "Orders", icon: ShoppingCart },
];

export function AdminNav({ name }: { name: string }) {
  const pathname = usePathname();
  return (
    <aside className="lg:sticky lg:top-24 lg:self-start">
      <div className="glass rounded-[22px] p-2">
        <p className="px-3 pb-2 pt-2 text-xs text-[color:var(--color-graphite)]">Signed in as {name}</p>
        <nav aria-label="Admin" className="flex gap-1 overflow-x-auto lg:flex-col">
          {LINKS.map((l) => {
            const active = l.exact ? pathname === l.href : pathname.startsWith(l.href);
            return (
              <Link
                key={l.href}
                href={l.href}
                className={clsx(
                  "flex shrink-0 items-center gap-2.5 rounded-[14px] px-3 py-2.5 text-sm font-medium transition",
                  active ? "bg-[color:var(--color-ink)] text-white" : "hover:bg-[color:var(--color-ink)]/5",
                )}
              >
                <l.icon size={17} />
                {l.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </aside>
  );
}
