"use client";

import clsx from "clsx";
import { ArrowUpRight, ChevronDown, CircleHelp, Heart, LayoutDashboard, LogOut, Package, Search, ShoppingBag, Sparkles, UserRound } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { logout } from "@/app/actions/auth";
import { CATEGORIES } from "@/lib/catalog";
import { pigmentClass } from "@/lib/pigments";
import { Avatar } from "./avatar";
import { Wordmark } from "./logo";
import { useCart, useKitModal } from "./providers";
import { SearchOverlay } from "./search-overlay";
import { useWishlist } from "./wishlist";

const EASE = [0.22, 1, 0.36, 1] as const;
const SPRING = { type: "spring", stiffness: 420, damping: 36 } as const;

const AISLE_LINE: Record<string, string> = {
  writing: "Fountain pens, gel pens, pencils",
  paper: "Notebooks, journals, sketch pads",
  art: "Paints, pastels, brushes, canvas",
  school: "Geometry, calculators, essentials",
};

export function SiteHeader() {
  const { user, count, bump, open: openCart } = useCart();
  const { count: saved } = useWishlist();
  const { openKitBuilder } = useKitModal();
  const pathname = usePathname();
  const [searchOpen, setSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [flyout, setFlyout] = useState(false);
  const [hovered, setHovered] = useState<string | null>(null);
  const [compact, setCompact] = useState(false);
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

  // The pill tightens once the page scrolls; sticky bars below read --hdr.
  useEffect(() => {
    const onScroll = () => setCompact(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => {
    document.documentElement.style.setProperty("--hdr", compact ? "62px" : "72px");
  }, [compact]);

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
    closeTimer.current = setTimeout(() => setFlyout(false), 140);
  };

  const active = pathname.startsWith("/class-lists") ? "lists" : pathname.startsWith("/shop") || pathname.startsWith("/products") ? "shop" : null;
  const lit = hovered ?? active;

  const links: { key: string; label: string; href: string }[] = [
    ...CATEGORIES.map((c) => ({ key: c.slug, label: c.label, href: `/shop?category=${c.slug}` })),
    { key: "lists", label: "Class Lists", href: "/class-lists" },
  ];

  return (
    <>
      <header className="sticky top-0 z-50 px-2.5 pt-2.5 sm:px-4">
        <div
          className={clsx(
            "glass relative mx-auto max-w-[1240px] rounded-full transition-[box-shadow,background-color] duration-500",
            compact && "shadow-[0_18px_40px_-22px_rgb(17_19_26/0.45)]",
          )}
        >
          <nav
            aria-label="Main"
            className={clsx("flex items-center gap-1 pl-4 pr-1.5 transition-[height] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] sm:pl-5", compact ? "h-[50px]" : "h-[58px]")}
          >
            <Link href="/" aria-label="InkWell home" className="mr-3 shrink-0 rounded-full py-1 text-ink">
              <Wordmark />
            </Link>

            <div className="hidden flex-1 items-center justify-center lg:flex" onMouseLeave={() => { setHovered(null); closeFly(); }}>
              <NavItem id="shop" lit={lit}>
                <button
                  type="button"
                  className="relative z-10 inline-flex items-center gap-1 rounded-full px-3.5 py-2 text-[14px] font-semibold"
                  onMouseEnter={() => { setHovered("shop"); openFly(); }}
                  onFocus={openFly}
                  onClick={() => setFlyout((f) => !f)}
                  aria-expanded={flyout}
                  aria-controls="shop-flyout"
                >
                  Shop <ChevronDown size={14} className={clsx("transition-transform duration-300", flyout && "rotate-180")} />
                </button>
              </NavItem>
              {links.map((l) => (
                <NavItem key={l.key} id={l.key} lit={lit}>
                  <Link
                    href={l.href}
                    className="relative z-10 block rounded-full px-3.5 py-2 text-[14px] font-medium text-ink/80 transition-colors hover:text-ink"
                    onMouseEnter={() => { setHovered(l.key); closeFly(); }}
                  >
                    {l.label}
                  </Link>
                </NavItem>
              ))}
              <NavItem id="ai" lit={lit}>
                <button
                  type="button"
                  onClick={() => openKitBuilder()}
                  onMouseEnter={() => { setHovered("ai"); closeFly(); }}
                  className="relative z-10 inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[14px] font-semibold text-cobalt"
                  data-testid="nav-kit-builder"
                >
                  <Sparkles size={14} />
                  <span className="ai-text">AI Kit Builder</span>
                </button>
              </NavItem>
            </div>

            <div className="ml-auto flex items-center gap-0.5 lg:ml-0">
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                aria-label="Search"
                className="grid h-10 w-10 place-items-center rounded-full text-ink/85 transition hover:bg-ink/[0.06] hover:text-ink xl:flex xl:w-auto xl:gap-2 xl:px-3.5"
              >
                <Search size={17} strokeWidth={2} />
                <span className="hidden text-[13px] font-medium text-ink-3 xl:inline">Search</span>
                <kbd className="hidden rounded-md bg-ink/[0.06] px-1.5 py-0.5 text-[11px] text-ink-3 xl:inline">Ctrl K</kbd>
              </button>
              {user && (
                <Link
                  href="/wishlist"
                  aria-label={`Wishlist, ${saved} saved`}
                  className="relative grid h-10 w-10 place-items-center rounded-full text-ink/85 transition hover:bg-ink/[0.06] hover:text-ink"
                  data-testid="wishlist-link"
                >
                  <Heart size={18} strokeWidth={2} />
                  {saved > 0 && (
                    <span className="absolute right-0.5 top-0.5 grid h-[17px] min-w-[17px] place-items-center rounded-full bg-rose px-1 text-[10px] font-semibold leading-none text-white" data-tabular data-testid="wishlist-count">
                      {saved}
                    </span>
                  )}
                </Link>
              )}
              {user ? (
                <>
                  <AccountMenu user={user} />
                  <Link href="/account" aria-label="Your account" className="grid h-10 w-10 place-items-center rounded-full sm:hidden" data-testid="account-link-mobile">
                    <Avatar user={user} size={28} className="ring-1 ring-hair" />
                  </Link>
                </>
              ) : (
                <Link
                  href={`/login?redirect=${encodeURIComponent(pathname)}`}
                  className="hidden h-10 items-center rounded-full px-3.5 text-[14px] font-semibold text-ink/85 transition hover:bg-ink/[0.06] hover:text-ink sm:inline-flex"
                >
                  Sign in
                </Link>
              )}
              <button
                type="button"
                onClick={openCart}
                className="relative ml-1 inline-flex h-10 items-center gap-2 rounded-full bg-night pl-3.5 pr-2 text-[14px] font-semibold text-canvas transition hover:bg-night-3"
                aria-label={`Open cart, ${count} item${count === 1 ? "" : "s"}`}
                data-testid="cart-button"
                data-magnetic
              >
                <ShoppingBag size={16} strokeWidth={2.2} />
                <span className="hidden sm:inline">Cart</span>
                <span
                  key={bump}
                  data-testid="cart-count"
                  data-tabular
                  className={clsx(
                    "grid h-[22px] min-w-[22px] place-items-center rounded-full px-1.5 text-[11px] font-bold leading-none",
                    count ? "bg-accent text-accent-ink" : "bg-canvas/15 text-canvas/70",
                    bump > 0 && count > 0 && "animate-badge-pop",
                  )}
                >
                  {count}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setMenuOpen((o) => !o)}
                className="relative ml-1 grid h-10 w-10 place-items-center rounded-full transition hover:bg-ink/[0.06] lg:hidden"
                aria-label={menuOpen ? "Close menu" : "Open menu"}
                aria-expanded={menuOpen}
              >
                <span className={clsx("absolute h-[2px] w-[17px] rounded bg-ink transition duration-300", menuOpen ? "rotate-45" : "-translate-y-[4px]")} />
                <span className={clsx("absolute h-[2px] w-[17px] rounded bg-ink transition duration-300", menuOpen ? "-rotate-45" : "translate-y-[4px]")} />
              </button>
            </div>
          </nav>

          {/* Desktop shop panel: a compact glass card under the pill, not a full-width mega menu */}
          <AnimatePresence>
            {flyout && (
              <motion.div
                id="shop-flyout"
                initial={{ opacity: 0, y: -8, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -8, scale: 0.98 }}
                transition={{ duration: 0.32, ease: EASE }}
                className="glass-strong absolute left-1/2 top-[calc(100%+10px)] hidden w-[min(760px,calc(100vw-32px))] -translate-x-1/2 overflow-hidden rounded-[28px] p-3 shadow-[var(--shadow-float)] lg:block"
                onMouseEnter={openFly}
                onMouseLeave={closeFly}
              >
                <div className="grid grid-cols-[1.35fr_1fr] gap-3">
                  <ul className="grid grid-cols-2 gap-2">
                    {CATEGORIES.map((c) => (
                      <li key={c.slug}>
                        <Link
                          href={`/shop?category=${c.slug}`}
                          className={clsx("group block h-full rounded-[20px] bg-[var(--pg-tint)] p-4 transition hover:-translate-y-0.5", pigmentClass(c.slug))}
                         
                        >
                          <span className="flex items-center justify-between">
                            <span className="font-display text-[22px] font-semibold tracking-[-0.02em] text-[var(--pg-deep)]">{c.label}</span>
                            <ArrowUpRight size={16} className="text-[var(--pg-deep)] opacity-0 transition group-hover:opacity-100" />
                          </span>
                          <span className="mt-1 block text-[13px] text-ink-2">{AISLE_LINE[c.slug]}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                  <div className="flex flex-col justify-between rounded-[20px] bg-night p-5 text-canvas">
                    <ul className="space-y-2 text-[14px] font-medium">
                      <li><Link href="/shop" className="hover:text-accent">All products</Link></li>
                      <li><Link href="/class-lists" className="hover:text-accent">Class lists</Link></li>
                      <li><Link href="/shop?sort=rating" className="hover:text-accent">Top rated</Link></li>
                      <li><Link href="/shop?sort=newest" className="hover:text-accent">New arrivals</Link></li>
                      <li><Link href="/orders" className="hover:text-accent">Order status</Link></li>
                    </ul>
                    <div className="mt-5 rounded-[14px] bg-canvas/[0.07] p-3 text-[13px] leading-snug text-canvas/80">
                      <span className="font-mono text-[15px] font-semibold text-accent">10+ = 10% off</span>
                      <br />
                      Free delivery over ₹499. Name labels for ₹99.
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </header>

      {/* Mobile menu: a full-height ink sheet */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            className="fixed inset-0 z-40 overflow-y-auto bg-night pt-[84px] text-canvas lg:hidden"
            initial={{ clipPath: "inset(0 0 100% 0)" }}
            animate={{ clipPath: "inset(0 0 0% 0)" }}
            exit={{ clipPath: "inset(0 0 100% 0)" }}
            transition={{ duration: 0.55, ease: EASE }}
            data-lenis-prevent
          >
            <motion.ul
              className="px-7 pb-12"
              initial="hidden"
              animate="show"
              variants={{ hidden: {}, show: { transition: { staggerChildren: 0.045, delayChildren: 0.15 } } }}
            >
              {[
                { href: "/shop", label: "Shop all" },
                ...CATEGORIES.map((c) => ({ href: `/shop?category=${c.slug}`, label: c.label })),
                { href: "/class-lists", label: "Class Lists" },
              ].map((l) => (
                <motion.li key={l.href} variants={{ hidden: { opacity: 0, y: 24 }, show: { opacity: 1, y: 0, transition: { duration: 0.55, ease: EASE } } }}>
                  <Link href={l.href} className="flex items-center justify-between border-b border-night-line py-3 font-display text-[36px] font-medium tracking-[-0.03em]">
                    {l.label}
                    <ArrowUpRight size={22} className="text-canvas/40" />
                  </Link>
                </motion.li>
              ))}
              <motion.li variants={{ hidden: { opacity: 0, y: 24 }, show: { opacity: 1, y: 0 } }}>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    openKitBuilder();
                  }}
                  className="flex w-full items-center gap-3 py-4 text-left font-display text-[36px] font-medium tracking-[-0.03em] text-cobalt-soft"
                >
                  <Sparkles size={24} /> AI Kit Builder
                </button>
              </motion.li>
              <motion.li className="mt-6" variants={{ hidden: { opacity: 0 }, show: { opacity: 1 } }}>
                {user ? (
                  <div className="space-y-3 text-[16px] font-medium text-canvas/75">
                    <Link href="/account" className="mb-5 flex items-center gap-3.5 rounded-[20px] bg-canvas/[0.07] p-3">
                      <Avatar user={user} size={44} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[16px] font-semibold text-canvas">{user.name}</span>
                        <span className="block truncate text-[13px] font-normal text-canvas/60">Manage your account</span>
                      </span>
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
                  <>
                    <Link href={`/login?redirect=${encodeURIComponent(pathname)}`} className="btn btn-primary btn-lg w-full">
                      Sign in
                    </Link>
                    <Link href="/help" className="mt-5 block text-[16px] font-medium text-canvas/70">
                      Help centre
                    </Link>
                  </>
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

/** A nav slot; the lit one carries the sliding ink pill. */
function NavItem({ id, lit, children }: { id: string; lit: string | null; children: React.ReactNode }) {
  return (
    <div className="relative">
      {lit === id && <motion.span layoutId="nav-lit" transition={SPRING} className={clsx("absolute inset-0 rounded-full", id === "ai" ? "bg-cobalt/10" : "bg-ink/[0.07]")} />}
      {children}
    </div>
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
  const item = "flex items-center gap-3 rounded-[12px] px-3 py-2.5 text-[15px] font-medium hover:bg-ink/[0.06]";
  return (
    <div ref={ref} className="relative hidden sm:block">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={`Account: ${name}`}
        className="grid h-10 w-10 place-items-center rounded-full transition hover:bg-ink/[0.06]"
        data-testid="account-menu"
      >
        <Avatar user={user} size={28} className="ring-1 ring-hair" />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            role="menu"
            initial={{ opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.97 }}
            transition={{ duration: 0.22, ease: EASE }}
            className="glass-strong absolute right-0 mt-3 w-64 origin-top-right overflow-hidden rounded-[22px] p-2 shadow-[var(--shadow-float)]"
          >
            <Link role="menuitem" href="/account" className="mb-1 flex items-center gap-3 rounded-[14px] px-3 py-2.5 hover:bg-ink/[0.06]" data-testid="account-link">
              <Avatar user={user} size={36} />
              <span className="min-w-0">
                <span className="block truncate text-[15px] font-semibold">{name}</span>
                <span className="block truncate text-[12.5px] text-ink-2">{user.email}</span>
              </span>
            </Link>
            <div className="mx-3 my-1 h-px bg-hair" />
            <Link role="menuitem" href="/account" className={item}>
              <UserRound size={17} className="text-ink-2" /> Account settings
            </Link>
            <Link role="menuitem" href="/wishlist" className={item}>
              <Heart size={17} className="text-ink-2" /> Wishlist
            </Link>
            <Link role="menuitem" href="/orders" className={item}>
              <Package size={17} className="text-ink-2" /> Orders
            </Link>
            {isAdmin && (
              <Link role="menuitem" href="/admin" className={item}>
                <LayoutDashboard size={17} className="text-ink-2" /> Admin dashboard
              </Link>
            )}
            <Link role="menuitem" href="/help" className={item}>
              <CircleHelp size={17} className="text-ink-2" /> Help centre
            </Link>
            <form action={logout}>
              <button role="menuitem" className={clsx(item, "w-full")} data-testid="logout">
                <LogOut size={17} className="text-ink-2" /> Sign out
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
