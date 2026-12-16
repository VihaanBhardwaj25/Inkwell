"use client";

import clsx from "clsx";
import { Bell, BellRing, Heart } from "lucide-react";
import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { toggleStockAlert, toggleWishlist } from "@/app/actions/wishlist";
import { useCart } from "./providers";

type Ctx = {
  ids: Set<number>;
  count: number;
  has: (id: number) => boolean;
  toggle: (id: number, name?: string) => void;
  alerting: (id: number) => boolean;
  toggleAlert: (id: number) => void;
};
const WishlistContext = createContext<Ctx | null>(null);

export function useWishlist() {
  const ctx = useContext(WishlistContext);
  if (!ctx) throw new Error("useWishlist must be used inside WishlistProvider");
  return ctx;
}

/** Holds the shopper's saved product ids so every heart fills instantly (optimistic, reverted on error). */
export function WishlistProvider({ initialIds, initialAlertIds = [], children }: { initialIds: number[]; initialAlertIds?: number[]; children: ReactNode }) {
  const { user, requireLogin } = useCart();
  const router = useRouter();
  const [ids, setIds] = useState(() => new Set(initialIds));
  const [alerts, setAlerts] = useState(() => new Set(initialAlertIds));
  const [seenUser, setSeenUser] = useState(user?.id);
  if (seenUser !== user?.id) {
    setSeenUser(user?.id);
    setIds(new Set(initialIds));
    setAlerts(new Set(initialAlertIds));
  }

  const toggleAlert = useCallback(
    (id: number) => {
      if (!user) {
        requireLogin("Sign in and we'll email you when it's back.");
        return;
      }
      const was = alerts.has(id);
      const flip = (on: boolean) =>
        setAlerts((prev) => {
          const next = new Set(prev);
          if (on) next.add(id);
          else next.delete(id);
          return next;
        });
      flip(!was);
      toggleStockAlert(id).then(
        (res) => {
          if (!res.ok) {
            flip(was);
            toast.error(res.error);
          } else toast.success(res.message ?? (res.data.on ? "We'll email you when it's back." : "Alert turned off."));
        },
        () => {
          flip(was);
          toast.error("Couldn't set that up. Check your connection.");
        },
      );
    },
    [alerts, user, requireLogin],
  );

  const toggle = useCallback(
    (id: number, name?: string) => {
      if (!user) {
        requireLogin("Sign in to save items to your wishlist.");
        return;
      }
      const wasSaved = ids.has(id);
      const flip = (save: boolean) =>
        setIds((prev) => {
          const next = new Set(prev);
          if (save) next.add(id);
          else next.delete(id);
          return next;
        });
      flip(!wasSaved);
      toggleWishlist(id).then(
        (res) => {
          if (!res.ok) {
            flip(wasSaved);
            toast.error(res.error);
          } else toast.success(res.data.saved ? `Saved${name ? ` ${name}` : ""} to your wishlist` : "Removed from your wishlist", { action: res.data.saved ? { label: "View", onClick: () => router.push("/wishlist") } : undefined });
        },
        () => {
          flip(wasSaved);
          toast.error("Couldn't update your wishlist. Check your connection.");
        },
      );
    },
    [ids, user, requireLogin, router],
  );

  const value = useMemo<Ctx>(
    () => ({ ids, count: ids.size, has: (id) => ids.has(id), toggle, alerting: (id) => alerts.has(id), toggleAlert }),
    [ids, toggle, alerts, toggleAlert],
  );
  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>;
}

export function WishlistButton({ productId, name, className, size = "md", withLabel }: { productId: number; name?: string; className?: string; size?: "sm" | "md"; withLabel?: boolean }) {
  const { has, toggle } = useWishlist();
  const saved = has(productId);
  const label = saved ? `Remove ${name ?? "this item"} from your wishlist` : `Save ${name ?? "this item"} to your wishlist`;
  return (
    <button
      type="button"
      aria-pressed={saved}
      aria-label={label}
      title={saved ? "Saved to wishlist" : "Save to wishlist"}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggle(productId, name);
      }}
      className={clsx(
        "group/heart inline-flex items-center justify-center gap-2 rounded-full transition active:scale-90",
        withLabel ? "btn btn-secondary min-h-[52px] px-5" : size === "sm" ? "h-9 w-9 bg-paper/85 shadow-[0_2px_10px_rgb(0_0_0/0.08)] backdrop-blur-xl hover:bg-paper" : "h-11 w-11 bg-paper/85 shadow-[0_2px_10px_rgb(0_0_0/0.08)] backdrop-blur-xl hover:bg-paper",
        className,
      )}
      data-testid="wishlist-toggle"
      data-saved={saved}
    >
      <Heart
        size={withLabel ? 19 : size === "sm" ? 17 : 19}
        strokeWidth={2}
        className={clsx("transition-[transform,color,fill] duration-300", saved ? "scale-110 fill-rose text-rose" : "text-ink group-hover/heart:text-rose")}
        aria-hidden
      />
      {withLabel && <span>{saved ? "Saved" : "Save for later"}</span>}
    </button>
  );
}

/** Out-of-stock call to action. Short labels on purpose: "Notify" on cards, "Notify when in stock" on the product page. */
export function NotifyButton({ productId, compact, className }: { productId: number; compact?: boolean; className?: string }) {
  const { alerting, toggleAlert } = useWishlist();
  const on = alerting(productId);
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggleAlert(productId);
      }}
      className={clsx(
        compact
          ? clsx("inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[13px] font-semibold shadow-[0_2px_10px_rgb(0_0_0/0.08)] backdrop-blur-xl transition", on ? "bg-night text-white" : "bg-paper/90 text-ink hover:bg-paper")
          : clsx("btn h-14 w-full text-[17px]", on ? "btn-dark" : "btn-primary"),
        className,
      )}
      data-testid="notify-toggle"
      data-on={on}
    >
      {on ? <BellRing size={compact ? 14 : 18} aria-hidden /> : <Bell size={compact ? 14 : 18} aria-hidden />}
      {compact ? (on ? "Notifying" : "Notify") : on ? "We'll notify you" : "Notify when in stock"}
    </button>
  );
}
