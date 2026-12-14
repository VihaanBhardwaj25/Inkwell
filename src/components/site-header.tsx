"use client";

import clsx from "clsx";
import { ChevronRight, CircleHelp, Heart, LayoutDashboard, LogOut, Package, Search, ShoppingBag, Sparkles, UserRound } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { logout } from "@/app/actions/auth";
import { CATEGORIES } from "@/lib/catalog";
import { Avatar } from "./avatar";
import { Wordmark } from "./logo";
import { useCart, useKitModal } from "./providers";
import { SearchOverlay } from "./search-overlay";
import { useWishlist } from "./wishlist";

const EASE = [0.22, 1, 0.36, 1] as const;

export function SiteHeader() {
  const { user, count, bump, open: openCart } = useCart();
  const { count: saved } = useWishlist();
  const { openKitBuilder } = useKitModal();
  const pathname = usePathname();
  const [searchOpen, setSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [flyout, setFlyout] = useState(false);
  const [seenPath, setSeenPath] = useState(pathname);
  if (seenPath !== pathname) {
    setSeenPath(pathname);
    setMenuOpen(false);
    setFlyout(false);
  }
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen(true);
      }
      if (e.key === "Escape") setFlyout(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  const openFly = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    setFlyout(true);
  };
  const closeFly = () => {
    closeTimer.current = setTimeout(() => setFlyout(false), 120);
  };

  const navLink = "rounded-full px-3 py-1.5 text-[13px] font-normal text-ink/80 transition hover:text-ink";

  return (
    <>
      <header className="sticky top-0 z-50">
        <div className={clsx("glass relative border-b border-black/[0.06] transition-colors", flyout && "!bg-white/95")}>
          <nav aria-label="Main" className="mx-auto flex h-[52px] max-w-[1240px] items-center gap-2 px-5 sm:px-6">
            <Link href="/" aria-label="InkWell home" className="-ml-1 mr-3 rounded-full px-1 py-1 text-ink">
              <Wordmark />
            </Link>

            <div className="hidden flex-1 items-center justify-center gap-1 lg:flex" onMouseLeave={closeFly}>
              <button
                type="button"
                className={clsx(navLink, flyout && "text-ink")}
                onMouseEnter={openFly}
                onFocus={openFly}
                onClick={() => setFlyout((f) => !f)}
                aria-expanded={flyout}
                aria-controls="shop-flyout"
              >
                Shop
              </button>
              {CATEGORIES.map((c) => (
                <Link key={c.slug} href={`/shop?category=${c.slug}`} className={navLink} onMouseEnter={closeFly}>
                  {c.label}
                </Link>
              ))}
              <Link href="/class-lists" className={clsx(navLink, pathname.startsWith("/class-lists") && "text-ink")} onMouseEnter={closeFly}>
                Class Lists
              </Link>
              <button type="button" onClick={() => openKitBuilder()} onMouseEnter={closeFly} className={clsx(navLink, "inline-flex items-center gap-1")} data-testid="nav-kit-builder">
                <Sparkles size={13} className="text-[#5a35eb]" />
                <span className="ai-text font-medium">AI Kit Builder</span>
              </button>
            </div>

            <div className="ml-auto flex items-center gap-0.5 lg:ml-0">
              <IconButton label="Search" onClick={() => setSearchOpen(true)}>
                <Search size={17} strokeWidth={1.9} />
              </IconButton>
              {user && (
                <Link
                  href="/wishlist"
                  aria-label={`Wishlist, ${saved} saved`}
                  className="relative grid h-9 w-9 place-items-center rounded-full text-ink/85 transition hover:bg-black/[0.05] hover:text-ink"
                  data-testid="wishlist-link"
                >
                  <Heart size={18} strokeWidth={1.9} />
                  {saved > 0 && (
                    <span className="absolute -right-0.5 -top-0.5 grid h-[17px] min-w-[17px] place-items-center rounded-full bg-rose px-1 text-[10px] font-semibold leading-none text-white" data-tabular data-testid="wishlist-count">
                      {saved}
                    </span>
                  )}
                </Link>
              )}
              {user ? (
                <>
                  <AccountMenu user={user} />
                  <Link href="/account" aria-label="Your account" className="grid h-9 w-9 place-items-center rounded-full sm:hidden" data-testid="account-link-mobile">
                    <Avatar user={user} size={28} className="ring-1 ring-hair" />
                  </Link>
                </>
              ) : (
                <Link href={`/login?redirect=${encodeURIComponent(pathname)}`} className="hidden h-9 items-center rounded-full px-3 text-[13px] text-ink/80 transition hover:text-ink sm:inline-flex">
                  Sign in
                </Link>
              )}
              <button
                type="button"
                onClick={openCart}
                className="relative grid h-9 w-9 place-items-center rounded-full text-ink/85 transition hover:bg-black/[0.05] hover:text-ink"
                aria-label={`Open cart, ${count} item${count === 1 ? "" : "s"}`}
                data-testid="cart-button"
              >
                <ShoppingBag size={18} strokeWidth={1.9} />
                <span
                  key={bump}
                  data-testid="cart-count"
                  data-tabular
                  className={clsx(
                    "absolute -right-0.5 -top-0.5 grid h-[17px] min-w-[17px] place-items-center rounded-full px-1 text-[10px] font-semibold leading-none",
                    count ? "bg-accent text-white" : "pointer-events-none bg-transparent text-transparent",
                    bump > 0 && count > 0 && "animate-badge-pop",
                  )}
                >
                  {count}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setMenuOpen((o) => !o)}
                className="relative ml-1 grid h-9 w-9 place-items-center rounded-full transition hover:bg-black/[0.05] lg:hidden"
                aria-label={menuOpen ? "Close menu" : "Open menu"}
                aria-expanded={menuOpen}
              >
                <span className={clsx("absolute h-[1.5px] w-[16px] rounded bg-ink transition duration-300", menuOpen ? "rotate-45" : "-translate-y-[4px]")} />
                <span className={clsx("absolute h-[1.5px] w-[16px] rounded bg-ink transition duration-300", menuOpen ? "-rotate-45" : "translate-y-[4px]")} />
              </button>
            </div>
          </nav>

          {/* Desktop flyout */}
          <AnimatePresence>
            {flyout && (
              <motion.div
                id="shop-flyout"
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.38, ease: EASE }}
                className="absolute inset-x-0 top-full hidden overflow-hidden border-b border-black/[0.06] bg-white/95 backdrop-blur-2xl lg:block"
                onMouseEnter={openFly}
                onMouseLeave={closeFly}
              >
                <div className="mx-auto grid max-w-[1240px] grid-cols-[1.3fr_1fr_1fr] gap-10 px-6 pb-12 pt-8">
                  <div>
                    <p className="t-micro mb-3 text-ink-3">Shop by category</p>
                    <ul className="space-y-1.5">
                      <li>
                        <Link href="/shop" className="text-[24px] font-semibold tracking-[-0.025em] hover:text-accent">All products</Link>
                      </li>
                      {CATEGORIES.map((c) => (
                        <li key={c.slug}>
                          <Link href={`/shop?category=${c.slug}`} className="text-[24px] font-semibold tracking-[-0.025em] hover:text-accent">
                            {c.label}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <p className="t-micro mb-3 text-ink-3">Quick links</p>
                    <ul className="t-small space-y-2.5 font-medium">
                      <li><Link href="/class-lists" className="hover:text-accent">Class lists</Link></li>
                      <li><button type="button" onClick={() => { setFlyout(false); openKitBuilder(); }} className="hover:text-accent">AI Kit Builder</button></li>
                      <li><Link href="/shop?sort=rating" className="hover:text-accent">Top rated</Link></li>
                      <li><Link href="/shop?sort=newest" className="hover:text-accent">New arrivals</Link></li>
                      <li><Link href="/orders" className="hover:text-accent">Order status</Link></li>
                      <li><Link href="/help" className="hover:text-accent">Help centre</Link></li>
                    </ul>
                  </div>
                  <div>
                    <p className="t-micro mb-3 text-ink-3">Ways to save</p>
                    <ul className="t-small space-y-2.5 font-medium">
                      <li>10% off when you buy 10 or more</li>
                      <li>Free delivery on orders over ₹499</li>
                      <li>Name labels for ₹99</li>
                    </ul>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </header>

      {/* Desktop flyout backdrop */}
      <AnimatePresence>
        {flyout && (
          <motion.div
            className="fixed inset-0 top-[52px] z-40 hidden bg-black/10 backdrop-blur-[6px] lg:block"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            onMouseEnter={closeFly}
            onClick={() => setFlyout(false)}
          />
        )}
      </AnimatePresence>

      {/* Mobile full-screen menu */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            className="glass-strong fixed inset-x-0 bottom-0 top-[52px] z-40 overflow-y-auto lg:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
          >
            <motion.ul
              className="px-8 pb-12 pt-6"
              initial="hidden"
              animate="show"
              variants={{ hidden: {}, show: { transition: { staggerChildren: 0.035, delayChildren: 0.05 } } }}
            >
              {[
                { href: "/shop", label: "Shop all" },
                ...CATEGORIES.map((c) => ({ href: `/shop?category=${c.slug}`, label: c.label })),
                { href: "/class-lists", label: "Class Lists" },
              ].map((l) => (
                <motion.li key={l.href} variants={{ hidden: { opacity: 0, y: -8 }, show: { opacity: 1, y: 0, transition: { duration: 0.4, ease: EASE } } }}>
                  <Link href={l.href} className="flex items-center justify-between py-2.5 text-[28px] font-semibold tracking-[-0.03em]">
                    {l.label}
                    <ChevronRight size={20} className="text-ink-3" />
                  </Link>
                </motion.li>
              ))}
              <motion.li variants={{ hidden: { opacity: 0, y: -8 }, show: { opacity: 1, y: 0 } }}>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    openKitBuilder();
                  }}
                  className="flex w-full items-center gap-2 py-2.5 text-left text-[28px] font-semibold tracking-[-0.03em]"
                >
                  <span className="ai-text">AI Kit Builder</span>
                </button>
              </motion.li>
              <motion.li className="mt-6 border-t border-hair pt-6" variants={{ hidden: { opacity: 0 }, show: { opacity: 1 } }}>
                {user ? (
                  <div className="t-small space-y-3 font-medium text-ink-2">
                    <Link href="/account" className="mb-5 flex items-center gap-3.5 rounded-[18px] bg-white/70 p-3 shadow-[inset_0_0_0_1px_var(--color-hair)]">
                      <Avatar user={user} size={44} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[16px] font-semibold text-ink">{user.name}</span>
                        <span className="block truncate text-[13px] font-normal text-ink-2">Manage your account</span>
                      </span>
                      <ChevronRight size={18} className="text-ink-3" aria-hidden />
                    </Link>
                    <Link href="/orders" className="block">Orders</Link>
                    <Link href="/wishlist" className="block">Wishlist</Link>
                    <Link href="/help" className="block">Help centre</Link>
                    {user.role === "admin" && <Link href="/admin" className="block">Admin dashboard</Link>}
                    <form action={logout}>
                      <button className="block">Sign out {user.name.split(" ")[0]}</button>
                    </form>
                  </div>
                ) : (
                  <Link href={`/login?redirect=${encodeURIComponent(pathname)}`} className="btn btn-primary w-full">
                    Sign in
                  </Link>
                )}
                {!user && (
                  <Link href="/help" className="t-small mt-5 block font-medium text-ink-2">
                    Help centre
                  </Link>
                )}
              </motion.li>
            </motion.ul>
          </motion.div>
        )}
      </AnimatePresence>

      <SearchOverlay open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}

function IconButton({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} className="grid h-9 w-9 place-items-center rounded-full text-ink/85 transition hover:bg-black/[0.05] hover:text-ink">
      {children}
    </button>
  );
}

function AccountMenu({ user }: { user: NonNullable<ReturnType<typeof useCart>["user"]> }) {
  const name = user.name;
  const isAdmin = user.role === "admin";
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
  return (
    <div ref={ref} className="relative hidden sm:block">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={`Account: ${name}`}
        className="grid h-9 w-9 place-items-center rounded-full transition hover:bg-black/[0.05]"
        data-testid="account-menu"
      >
        <Avatar user={user} size={28} className="ring-1 ring-hair" />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            role="menu"
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.2, ease: EASE }}
            className="glass-strong absolute right-0 mt-2 w-64 origin-top-right overflow-hidden rounded-[20px] p-2 shadow-[var(--shadow-float)]"
          >
            <Link role="menuitem" href="/account" className="mb-1 flex items-center gap-3 rounded-[14px] px-3 py-2.5 hover:bg-black/[0.05]" data-testid="account-link">
              <Avatar user={user} size={36} />
              <span className="min-w-0">
                <span className="block truncate text-[15px] font-semibold">{name}</span>
                <span className="block truncate text-[12.5px] text-ink-2">{user.email}</span>
              </span>
            </Link>
            <div className="mx-3 my-1 h-px bg-hair" />
            <Link role="menuitem" href="/account" className="flex items-center gap-3 rounded-[12px] px-3 py-2.5 text-[15px] hover:bg-black/[0.05]">
              <UserRound size={17} className="text-ink-2" /> Account settings
            </Link>
            <Link role="menuitem" href="/wishlist" className="flex items-center gap-3 rounded-[12px] px-3 py-2.5 text-[15px] hover:bg-black/[0.05]">
              <Heart size={17} className="text-ink-2" /> Wishlist
            </Link>
            <Link role="menuitem" href="/orders" className="flex items-center gap-3 rounded-[12px] px-3 py-2.5 text-[15px] hover:bg-black/[0.05]">
              <Package size={17} className="text-ink-2" /> Orders
            </Link>
            {isAdmin && (
              <Link role="menuitem" href="/admin" className="flex items-center gap-3 rounded-[12px] px-3 py-2.5 text-[15px] hover:bg-black/[0.05]">
                <LayoutDashboard size={17} className="text-ink-2" /> Admin dashboard
              </Link>
            )}
            <Link role="menuitem" href="/help" className="flex items-center gap-3 rounded-[12px] px-3 py-2.5 text-[15px] hover:bg-black/[0.05]">
              <CircleHelp size={17} className="text-ink-2" /> Help centre
            </Link>
            <form action={logout}>
              <button role="menuitem" className="flex w-full items-center gap-3 rounded-[12px] px-3 py-2.5 text-[15px] hover:bg-black/[0.05]" data-testid="logout">
                <LogOut size={17} className="text-ink-2" /> Sign out
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
