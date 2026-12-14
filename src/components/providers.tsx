"use client";

import { usePathname, useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";
import {
  addClassListToCart,
  addKitToCart,
  addToCart,
  buyAgain as buyAgainAction,
  setCartQuantity,
  setNameLabel,
  type BulkAddReport,
} from "@/app/actions/cart";
import { priceCart, type CartTotals } from "@/lib/pricing";
import type { CartState } from "@/lib/types";

export type ClientUser = { id: string; name: string; email: string; role: "user" | "admin"; avatarVersion: number } | null;

type Notice = { tone: "info" | "warn"; title: string; lines: string[] } | null;

type CartContextValue = {
  user: ClientUser;
  cart: CartState;
  totals: CartTotals;
  count: number;
  bump: number;
  isOpen: boolean;
  notice: Notice;
  pendingIds: Set<number>;
  open: () => void;
  close: () => void;
  dismissNotice: () => void;
  add: (productId: number, quantity?: number, opts?: { openDrawer?: boolean }) => Promise<boolean>;
  setQuantity: (productId: number, quantity: number) => Promise<void>;
  remove: (productId: number) => Promise<void>;
  setLabel: (label: string | null) => Promise<boolean>;
  addClassList: (classListId: number) => Promise<boolean>;
  addKit: (items: { productId: number; quantity: number }[]) => Promise<boolean>;
  buyAgain: (orderId: string) => Promise<boolean>;
  requireLogin: (message?: string) => void;
};

const CartContext = createContext<CartContextValue | null>(null);

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside <CartProvider>");
  return ctx;
}

function reportToNotice(title: string, report: BulkAddReport): Notice {
  if (!report.skipped.length) return null;
  return {
    tone: "warn",
    title,
    lines: report.skipped.map((s) => `${s.name} — ${s.reason}`),
  };
}

export function CartProvider({
  user,
  initialCart,
  children,
}: {
  user: ClientUser;
  initialCart: CartState;
  children: ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [cart, setCart] = useState<CartState>(initialCart);
  const [isOpen, setOpen] = useState(false);
  const [bump, setBump] = useState(0);
  const [notice, setNotice] = useState<Notice>(null);
  const [pendingIds, setPendingIds] = useState<Set<number>>(new Set());
  const seq = useRef(0);

  // When the server sends a fresh cart (login/logout/order placed) adopt it; close the drawer on navigation.
  const [seen, setSeen] = useState({ initialCart, pathname });
  if (seen.initialCart !== initialCart || seen.pathname !== pathname) {
    if (seen.initialCart !== initialCart) setCart(initialCart);
    if (seen.pathname !== pathname) setOpen(false);
    setSeen({ initialCart, pathname });
  }

  const totals = useMemo(
    () => priceCart(cart.lines.map((l) => ({ unitPrice: l.unitPrice, quantity: l.quantity })), { labelName: cart.labelName }),
    [cart],
  );

  const requireLogin = useCallback(
    (message = "Log in to save items to your cart.") => {
      toast(message, { description: "Your cart is saved to your account, so it follows you across devices." });
      const back = typeof window !== "undefined" ? window.location.pathname + window.location.search : "/";
      router.push(`/login?redirect=${encodeURIComponent(back)}`);
    },
    [router],
  );

  const markPending = (id: number, on: boolean) =>
    setPendingIds((prev) => {
      const next = new Set(prev);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });

  const add = useCallback<CartContextValue["add"]>(
    async (productId, quantity = 1, opts = {}) => {
      if (!user) {
        requireLogin();
        return false;
      }
      markPending(productId, true);
      const res = await addToCart(productId, quantity);
      markPending(productId, false);
      if (!res.ok) {
        if (res.needsLogin) requireLogin();
        else toast.error(res.error);
        return false;
      }
      setCart(res.data.cart);
      setBump((b) => b + 1);
      toast.success(res.message ?? "Added to cart", {
        action: opts.openDrawer === false ? undefined : { label: "View cart", onClick: () => setOpen(true) },
      });
      if (opts.openDrawer) setOpen(true);
      return true;
    },
    [user, requireLogin],
  );

  const setQuantity = useCallback<CartContextValue["setQuantity"]>(async (productId, quantity) => {
    const mySeq = ++seq.current;
    // optimistic
    setCart((c) => ({
      ...c,
      lines: quantity <= 0 ? c.lines.filter((l) => l.productId !== productId) : c.lines.map((l) => (l.productId === productId ? { ...l, quantity } : l)),
    }));
    markPending(productId, true);
    const res = await setCartQuantity(productId, quantity);
    markPending(productId, false);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    if (mySeq === seq.current) setCart(res.data.cart);
    if (res.message) toast(res.message);
    setBump((b) => b + 1);
  }, []);

  const remove = useCallback<CartContextValue["remove"]>((productId) => setQuantity(productId, 0), [setQuantity]);

  const setLabel = useCallback<CartContextValue["setLabel"]>(async (label) => {
    const res = await setNameLabel(label);
    if (!res.ok) {
      toast.error(res.error);
      return false;
    }
    setCart(res.data.cart);
    if (res.message) toast.success(res.message);
    return true;
  }, []);

  const handleBulk = useCallback(
    (title: string, report: BulkAddReport, nextCart: CartState) => {
      setCart(nextCart);
      setBump((b) => b + 1);
      const addedUnits = report.added.reduce((s, a) => s + a.quantity, 0);
      const n = reportToNotice(`${report.skipped.length} item${report.skipped.length === 1 ? "" : "s"} skipped`, report);
      setNotice(n);
      if (report.skipped.length) {
        toast.warning(
          addedUnits ? `${title}: added ${report.added.length} item${report.added.length === 1 ? "" : "s"}, skipped ${report.skipped.length}` : `${title}: nothing could be added`,
          { description: report.skipped.map((s) => `${s.name} — ${s.reason}`).join("\n"), duration: 10000 },
        );
      } else {
        toast.success(`${title}: added ${report.added.length} item${report.added.length === 1 ? "" : "s"} (${addedUnits} units)`);
      }
      if (addedUnits) setOpen(true);
      return addedUnits > 0;
    },
    [],
  );

  const addClassList = useCallback<CartContextValue["addClassList"]>(
    async (id) => {
      if (!user) {
        requireLogin("Log in to add this class list to your cart.");
        return false;
      }
      const res = await addClassListToCart(id);
      if (!res.ok) {
        if (res.needsLogin) requireLogin();
        else toast.error(res.error);
        return false;
      }
      return handleBulk(res.data.listName, res.data.report, res.data.cart);
    },
    [user, requireLogin, handleBulk],
  );

  const addKit = useCallback<CartContextValue["addKit"]>(
    async (items) => {
      if (!user) {
        requireLogin("Log in to add your kit to the cart.");
        return false;
      }
      const res = await addKitToCart(items);
      if (!res.ok) {
        if (res.needsLogin) requireLogin();
        else toast.error(res.error);
        return false;
      }
      return handleBulk("Kit", res.data.report, res.data.cart);
    },
    [user, requireLogin, handleBulk],
  );

  const buyAgain = useCallback<CartContextValue["buyAgain"]>(
    async (orderId) => {
      const res = await buyAgainAction(orderId);
      if (!res.ok) {
        if (res.needsLogin) requireLogin();
        else toast.error(res.error);
        return false;
      }
      return handleBulk("Buy again", res.data.report, res.data.cart);
    },
    [requireLogin, handleBulk],
  );

  const value = useMemo<CartContextValue>(
    () => ({
      user,
      cart,
      totals,
      count: totals.itemCount,
      bump,
      isOpen,
      notice,
      pendingIds,
      open: () => setOpen(true),
      close: () => setOpen(false),
      dismissNotice: () => setNotice(null),
      add,
      setQuantity,
      remove,
      setLabel,
      addClassList,
      addKit,
      buyAgain,
      requireLogin,
    }),
    [user, cart, totals, bump, isOpen, notice, pendingIds, add, setQuantity, remove, setLabel, addClassList, addKit, buyAgain, requireLogin],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

/* Kit builder modal ------------------------------------------------------- */
type KitModalCtx = { isOpen: boolean; seed: string; openKitBuilder: (seed?: string) => void; closeKitBuilder: () => void };
const KitModalContext = createContext<KitModalCtx | null>(null);

export function useKitModal() {
  const ctx = useContext(KitModalContext);
  if (!ctx) throw new Error("useKitModal must be used inside <KitModalProvider>");
  return ctx;
}

export function KitModalProvider({ children }: { children: ReactNode }) {
  const [isOpen, setOpen] = useState(false);
  const [seed, setSeed] = useState("");
  const pathname = usePathname();
  const [seenPath, setSeenPath] = useState(pathname);
  if (seenPath !== pathname) {
    setSeenPath(pathname);
    setOpen(false);
  }
  const value = useMemo(
    () => ({
      isOpen,
      seed,
      openKitBuilder: (s = "") => {
        setSeed(s);
        setOpen(true);
      },
      closeKitBuilder: () => setOpen(false),
    }),
    [isOpen, seed],
  );
  return <KitModalContext.Provider value={value}>{children}</KitModalContext.Provider>;
}
