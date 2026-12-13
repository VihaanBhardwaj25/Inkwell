"use client";

import clsx from "clsx";
import { ChevronDown, LayoutDashboard, LogOut, Menu, Package, Search, ShoppingBag, Sparkles, User, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { logout } from "@/app/actions/auth";
import { Wordmark } from "./logo";
import { useCart, useKitModal } from "./providers";
import { SearchOverlay } from "./search-overlay";

const NAV = [
  { href: "/shop", label: "Shop" },
  { href: "/class-lists", label: "Class lists" },
];

export function SiteHeader() {
  const { user, count, bump, open: openCart } = useCart();
  const { openKitBuilder } = useKitModal();
  const pathname = usePathname();
  const [searchOpen, setSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const [seenPath, setSeenPath] = useState(pathname);
  if (seenPath !== pathname) {
    setSeenPath(pathname);
    setMenuOpen(false);
  }
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <header className="sticky top-0 z-50 px-3 pt-3 sm:px-5">
      <nav aria-label="Main" className="glass mx-auto flex max-w-[76rem] items-center gap-1 rounded-full py-1.5 pl-4 pr-1.5 sm:gap-2">
        <Link href="/" className="mr-2 shrink-0 rounded-full py-1" aria-label="InkWell home">
          <Wordmark />
        </Link>
        <div className="hidden items-center gap-1 md:flex">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className={clsx(
                "rounded-full px-3.5 py-2 text-[0.9375rem] font-medium transition hover:bg-[color:var(--color-ink)]/5",
                pathname.startsWith(n.href) && "bg-[color:var(--color-ink)]/[0.07]",
              )}
            >
              {n.label}
            </Link>
          ))}
          <button
            type="button"
            onClick={() => openKitBuilder()}
            className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[0.9375rem] font-medium text-[color:var(--color-cobalt)] transition hover:bg-[color:var(--color-cobalt)]/8"
            data-testid="nav-kit-builder"
          >
            <Sparkles size={16} />
            AI Kit Builder
          </button>
        </div>

        <div className="ml-auto flex items-center gap-1">
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="hidden h-10 items-center gap-2 rounded-full bg-[color:var(--color-paper)]/70 px-3.5 text-sm text-[color:var(--color-graphite)] shadow-[inset_0_0_0_1px_rgb(24_34_63/0.1)] transition hover:bg-[color:var(--color-paper)] lg:inline-flex"
          >
            <Search size={16} />
            <span className="pr-6">Search pens, paints, brands…</span>
            <kbd className="rounded-md bg-[color:var(--color-ink)]/[0.06] px-1.5 py-0.5 text-[11px] font-semibold">⌘K</kbd>
          </button>
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="grid h-10 w-10 place-items-center rounded-full transition hover:bg-[color:var(--color-ink)]/5 lg:hidden"
            aria-label="Search"
          >
            <Search size={19} />
          </button>

          {user ? <AccountMenu name={user.name} isAdmin={user.role === "admin"} /> : (
            <Link href={`/login?redirect=${encodeURIComponent(pathname)}`} className="hidden rounded-full px-3.5 py-2 text-[0.9375rem] font-medium transition hover:bg-[color:var(--color-ink)]/5 sm:inline-flex">
              Log in
            </Link>
          )}

          <button
            type="button"
            onClick={openCart}
            className="relative inline-flex h-10 items-center gap-2 rounded-full bg-[color:var(--color-ink)] pl-3.5 pr-4 text-sm font-semibold text-[color:var(--color-paper)] transition hover:bg-[color:var(--color-ink-soft)]"
            aria-label={`Open cart, ${count} item${count === 1 ? "" : "s"}`}
            data-testid="cart-button"
          >
            <ShoppingBag size={17} />
            <span className="hidden sm:inline">Cart</span>
            <span
              key={bump}
              data-testid="cart-count"
              data-tabular
              className={clsx(
                "grid h-5 min-w-5 place-items-center rounded-full px-1 text-[11px] font-bold",
                count ? "bg-[color:var(--color-highlighter)] text-[color:var(--color-ink)]" : "bg-white/15",
                bump > 0 && "animate-badge-pop",
              )}
            >
              {count}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            className="grid h-10 w-10 place-items-center rounded-full transition hover:bg-[color:var(--color-ink)]/5 md:hidden"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
          >
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </nav>

      {menuOpen && (
        <div className="glass mx-auto mt-2 max-w-[76rem] rounded-[22px] p-2 md:hidden">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className="block rounded-[14px] px-4 py-3 font-medium hover:bg-[color:var(--color-ink)]/5">
              {n.label}
            </Link>
          ))}
          <button
            type="button"
            onClick={() => {
              setMenuOpen(false);
              openKitBuilder();
            }}
            className="flex w-full items-center gap-2 rounded-[14px] px-4 py-3 text-left font-medium text-[color:var(--color-cobalt)] hover:bg-[color:var(--color-ink)]/5"
          >
            <Sparkles size={16} /> AI Kit Builder
          </button>
          {user ? (
            <>
              <Link href="/orders" className="block rounded-[14px] px-4 py-3 font-medium hover:bg-[color:var(--color-ink)]/5">
                My orders
              </Link>
              {user.role === "admin" && (
                <Link href="/admin" className="block rounded-[14px] px-4 py-3 font-medium hover:bg-[color:var(--color-ink)]/5">
                  Admin dashboard
                </Link>
              )}
              <form action={logout}>
                <button className="w-full rounded-[14px] px-4 py-3 text-left font-medium hover:bg-[color:var(--color-ink)]/5">Log out</button>
              </form>
            </>
          ) : (
            <Link href={`/login?redirect=${encodeURIComponent(pathname)}`} className="block rounded-[14px] px-4 py-3 font-medium hover:bg-[color:var(--color-ink)]/5">
              Log in or sign up
            </Link>
          )}
        </div>
      )}

      <SearchOverlay open={searchOpen} onClose={() => setSearchOpen(false)} />
    </header>
  );
}

function AccountMenu({ name, isAdmin }: { name: string; isAdmin: boolean }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const [seenPath, setSeenPath] = useState(pathname);
  if (seenPath !== pathname) {
    setSeenPath(pathname);
    setOpen(false);
  }
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);
  const first = name.split(" ")[0];
  return (
    <div ref={ref} className="relative hidden sm:block">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="menu"
        className="inline-flex h-10 items-center gap-1.5 rounded-full px-3 text-[0.9375rem] font-medium transition hover:bg-[color:var(--color-ink)]/5"
        data-testid="account-menu"
      >
        <User size={17} />
        <span className="max-w-[8rem] truncate">{first}</span>
        <ChevronDown size={15} className={clsx("transition", open && "rotate-180")} />
      </button>
      {open && (
        <div role="menu" className="glass-strong absolute right-0 mt-2 w-56 overflow-hidden rounded-[18px] p-1.5 shadow-[var(--shadow-lift)]">
          <p className="truncate px-3 pb-2 pt-2 text-xs text-[color:var(--color-graphite)]">Signed in as {name}</p>
          <Link role="menuitem" href="/orders" className="flex items-center gap-2.5 rounded-[12px] px-3 py-2.5 text-sm font-medium hover:bg-[color:var(--color-ink)]/5">
            <Package size={16} /> My orders
          </Link>
          {isAdmin && (
            <Link role="menuitem" href="/admin" className="flex items-center gap-2.5 rounded-[12px] px-3 py-2.5 text-sm font-medium hover:bg-[color:var(--color-ink)]/5">
              <LayoutDashboard size={16} /> Admin dashboard
            </Link>
          )}
          <form action={logout}>
            <button role="menuitem" className="flex w-full items-center gap-2.5 rounded-[12px] px-3 py-2.5 text-sm font-medium hover:bg-[color:var(--color-ink)]/5" data-testid="logout">
              <LogOut size={16} /> Log out
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
