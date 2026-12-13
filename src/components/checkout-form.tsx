"use client";

import clsx from "clsx";
import { CreditCard, FlaskConical, Loader2, LocateFixed, Lock, MapPinOff, Smartphone } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { placeOrder } from "@/app/actions/orders";
import { INDIAN_STATES, matchState } from "@/lib/india";
import { formatINR } from "@/lib/money";
import { formatCardNumber, formatExpiry, TEST_CARDS } from "@/lib/payment";
import { priceLine } from "@/lib/pricing";
import { TotalsRows } from "./cart-drawer";
import { NameLabelEditor } from "./name-label";
import { ProductImage } from "./product-image";
import { useCart } from "./providers";

type Address = { fullName: string; phone: string; addressLine1: string; addressLine2: string; city: string; state: string; pincode: string };
type GeoState = { status: "idle" | "locating" | "looking-up" | "done" | "denied" | "error"; message?: string };

export function CheckoutForm({ defaults, hasSaved }: { defaults: Address; hasSaved: boolean }) {
  const router = useRouter();
  const { cart, totals } = useCart();
  const [addr, setAddr] = useState<Address>(defaults);
  const [method, setMethod] = useState<"card" | "upi">("card");
  const [card, setCard] = useState({ cardName: "", cardNumber: "", expiry: "", cvc: "" });
  const [upiId, setUpiId] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [placing, setPlacing] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [geo, setGeo] = useState<GeoState>({ status: "idle" });

  const set = (k: keyof Address) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setAddr((a) => ({ ...a, [k]: e.target.value }));

  const useMyLocation = () => {
    if (!("geolocation" in navigator)) {
      setGeo({ status: "error", message: "Your browser doesn't support location. Type your address instead." });
      return;
    }
    setGeo({ status: "locating" });
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        setGeo({ status: "looking-up" });
        try {
          const res = await fetch(`/api/geo/reverse?lat=${pos.coords.latitude}&lon=${pos.coords.longitude}`);
          const j = await res.json();
          if (!res.ok) throw new Error(j.error);
          setAddr((a) => ({
            ...a,
            city: j.city ?? a.city,
            state: matchState(j.state) ?? a.state,
            pincode: j.pincode && /^[1-9]\d{5}$/.test(j.pincode) ? j.pincode : a.pincode,
            addressLine2: a.addressLine2 || j.locality || "",
          }));
          setGeo({ status: "done", message: `Filled from your location: ${[j.city, j.state, j.pincode].filter(Boolean).join(", ")}. Check the details and add your house number.` });
        } catch (err) {
          setGeo({ status: "error", message: (err as Error).message || "We couldn't look up your address. Type it in instead." });
        }
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          setGeo({ status: "denied", message: "Location access is blocked. Allow location for this site in your browser settings, or type your address below." });
        } else if (err.code === err.TIMEOUT) {
          setGeo({ status: "error", message: "Finding your location took too long. Try again or type your address." });
        } else {
          setGeo({ status: "error", message: "Your location isn't available right now. Type your address instead." });
        }
      },
      { enableHighAccuracy: false, timeout: 12000, maximumAge: 300000 },
    );
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});
    setFormError(null);
    setPlacing(true);
    const res = await placeOrder({
      address: addr,
      payment: method === "card" ? { method: "card", ...card } : { method: "upi", upiId },
    });
    if (!res.ok) {
      setPlacing(false);
      setErrors(res.fieldErrors ?? {});
      setFormError(res.error);
      toast.error(res.error);
      document.querySelector("[aria-invalid='true']")?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    toast.success(`Order ${res.data.orderNumber} placed`);
    router.replace(`/orders/${res.data.orderId}?placed=1`);
    router.refresh();
  };

  if (cart.lines.length === 0 && !placing) {
    return (
      <div className="mx-auto max-w-xl px-5 pt-16 text-center">
        <h1 className="text-4xl">Your cart is empty</h1>
        <p className="mt-2 text-[color:var(--color-graphite)]">Add a few things first — or let the AI Kit Builder put a kit together.</p>
        <Link href="/shop" className="btn btn-ink mt-6">
          Browse the shop
        </Link>
      </div>
    );
  }

  const err = (k: string) => (errors[k] ? <p className="mt-1.5 text-sm text-[color:var(--color-danger)]">{errors[k]}</p> : null);

  return (
    <form onSubmit={submit} className="mx-auto max-w-[76rem] px-5 pt-10" noValidate data-testid="checkout-form">
      <h1 className="text-[2.6rem] leading-tight">Checkout</h1>
      <div className="mt-3 inline-flex items-center gap-2 rounded-full bg-[color:var(--color-highlighter)]/40 px-3.5 py-1.5 text-sm font-medium">
        <FlaskConical size={15} />
        Test checkout — payments are simulated and no real money is charged.
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_24rem]">
        <div className="space-y-8">
          {/* Address */}
          <section className="paper-card p-5 sm:p-7" aria-labelledby="ship-h">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 id="ship-h" className="text-2xl">
                Shipping address
              </h2>
              <button type="button" onClick={useMyLocation} className="btn btn-ghost btn-sm" disabled={geo.status === "locating" || geo.status === "looking-up"} data-testid="use-location">
                {geo.status === "locating" || geo.status === "looking-up" ? <Loader2 size={16} className="animate-spin" /> : <LocateFixed size={16} />}
                {geo.status === "locating" ? "Finding you…" : geo.status === "looking-up" ? "Looking up address…" : "Use my location"}
              </button>
            </div>
            {hasSaved && <p className="mt-1 text-sm text-[color:var(--color-graphite)]">Filled from your last order.</p>}
            {geo.message && (
              <p
                role="status"
                className={clsx(
                  "mt-4 flex items-start gap-2 rounded-[12px] p-3 text-sm",
                  geo.status === "done" ? "bg-[color:var(--color-viridian)]/10 text-[color:var(--color-viridian)]" : "bg-[color:var(--color-terracotta)]/10 text-[color:var(--color-terracotta)]",
                )}
                data-testid="geo-status"
              >
                {geo.status === "done" ? <LocateFixed size={16} className="mt-0.5 shrink-0" /> : <MapPinOff size={16} className="mt-0.5 shrink-0" />}
                {geo.message}
              </p>
            )}
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor="fullName">Full name</label>
                <input id="fullName" className="field" autoComplete="name" value={addr.fullName} onChange={set("fullName")} aria-invalid={Boolean(errors.fullName)} />
                {err("fullName")}
              </div>
              <div>
                <label className="label" htmlFor="phone">Mobile number</label>
                <input id="phone" className="field" inputMode="tel" autoComplete="tel-national" placeholder="98765 43210" value={addr.phone} onChange={set("phone")} aria-invalid={Boolean(errors.phone)} data-testid="addr-phone" />
                {err("phone")}
              </div>
              <div className="sm:col-span-2">
                <label className="label" htmlFor="addressLine1">Flat, house no., building, street</label>
                <input id="addressLine1" className="field" autoComplete="address-line1" value={addr.addressLine1} onChange={set("addressLine1")} aria-invalid={Boolean(errors.addressLine1)} data-testid="addr-line1" />
                {err("addressLine1")}
              </div>
              <div className="sm:col-span-2">
                <label className="label" htmlFor="addressLine2">Area, locality or landmark <span className="font-normal text-[color:var(--color-faint)]">(optional)</span></label>
                <input id="addressLine2" className="field" autoComplete="address-line2" value={addr.addressLine2} onChange={set("addressLine2")} />
              </div>
              <div>
                <label className="label" htmlFor="city">City</label>
                <input id="city" className="field" autoComplete="address-level2" value={addr.city} onChange={set("city")} aria-invalid={Boolean(errors.city)} data-testid="addr-city" />
                {err("city")}
              </div>
              <div>
                <label className="label" htmlFor="pincode">PIN code</label>
                <input id="pincode" className="field" inputMode="numeric" maxLength={6} autoComplete="postal-code" value={addr.pincode} onChange={set("pincode")} aria-invalid={Boolean(errors.pincode)} data-testid="addr-pincode" />
                {err("pincode")}
              </div>
              <div className="sm:col-span-2">
                <label className="label" htmlFor="state">State</label>
                <select id="state" className="field" autoComplete="address-level1" value={addr.state} onChange={set("state")} aria-invalid={Boolean(errors.state)} data-testid="addr-state">
                  <option value="">Choose a state</option>
                  {addr.state && !INDIAN_STATES.includes(addr.state) && <option value={addr.state}>{addr.state}</option>}
                  {INDIAN_STATES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
                {err("state")}
              </div>
            </div>
          </section>

          <NameLabelEditor variant="page" />

          {/* Payment */}
          <section className="paper-card p-5 sm:p-7" aria-labelledby="pay-h">
            <h2 id="pay-h" className="text-2xl">Payment</h2>
            <div className="mt-4 rounded-[14px] border border-dashed border-[color:var(--color-ochre)] bg-[color:var(--color-highlighter)]/15 p-4 text-sm">
              <p className="font-semibold">Simulated payment — nothing is charged</p>
              <p className="mt-1 text-[color:var(--color-ink-soft)]">
                Use test card <b data-tabular>{TEST_CARDS.success}</b>, any future expiry and any 3-digit CVC. Card <span data-tabular>{TEST_CARDS.decline}</span> always declines.
              </p>
              <button
                type="button"
                className="mt-3 text-sm font-semibold text-[color:var(--color-cobalt)] hover:underline"
                onClick={() => {
                  setMethod("card");
                  setCard({ cardName: addr.fullName || "Test Shopper", cardNumber: TEST_CARDS.success, expiry: "12/29", cvc: "123" });
                }}
                data-testid="fill-test-card"
              >
                Fill in the test card
              </button>
            </div>

            <div role="tablist" aria-label="Payment method" className="mt-5 grid grid-cols-2 gap-2">
              {([
                ["card", "Card", CreditCard],
                ["upi", "UPI", Smartphone],
              ] as const).map(([m, label, Icon]) => (
                <button
                  key={m}
                  type="button"
                  role="tab"
                  aria-selected={method === m}
                  onClick={() => setMethod(m)}
                  className={clsx(
                    "flex items-center justify-center gap-2 rounded-[12px] p-3 font-semibold transition",
                    method === m ? "bg-[color:var(--color-ink)] text-white" : "bg-[color:var(--color-linen)] hover:bg-[color:var(--color-linen-deep)]",
                  )}
                >
                  <Icon size={17} /> {label}
                </button>
              ))}
            </div>

            {method === "card" ? (
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="label" htmlFor="cardName">Name on card</label>
                  <input id="cardName" className="field" autoComplete="cc-name" value={card.cardName} onChange={(e) => setCard((c) => ({ ...c, cardName: e.target.value }))} aria-invalid={Boolean(errors.cardName)} />
                  {err("cardName")}
                </div>
                <div className="sm:col-span-2">
                  <label className="label" htmlFor="cardNumber">Card number</label>
                  <input id="cardNumber" className="field" inputMode="numeric" autoComplete="cc-number" placeholder="4242 4242 4242 4242" value={card.cardNumber} onChange={(e) => setCard((c) => ({ ...c, cardNumber: formatCardNumber(e.target.value) }))} aria-invalid={Boolean(errors.cardNumber)} data-tabular />
                  {err("cardNumber")}
                </div>
                <div>
                  <label className="label" htmlFor="expiry">Expiry (MM/YY)</label>
                  <input id="expiry" className="field" inputMode="numeric" autoComplete="cc-exp" placeholder="12/29" value={card.expiry} onChange={(e) => setCard((c) => ({ ...c, expiry: formatExpiry(e.target.value) }))} aria-invalid={Boolean(errors.expiry)} />
                  {err("expiry")}
                </div>
                <div>
                  <label className="label" htmlFor="cvc">CVC</label>
                  <input id="cvc" className="field" inputMode="numeric" autoComplete="cc-csc" maxLength={4} placeholder="123" value={card.cvc} onChange={(e) => setCard((c) => ({ ...c, cvc: e.target.value.replace(/\D/g, "") }))} aria-invalid={Boolean(errors.cvc)} />
                  {err("cvc")}
                </div>
              </div>
            ) : (
              <div className="mt-5">
                <label className="label" htmlFor="upi">UPI ID</label>
                <input id="upi" className="field" placeholder="yourname@okbank" value={upiId} onChange={(e) => setUpiId(e.target.value.trim())} aria-invalid={Boolean(errors.upiId)} />
                {err("upiId")}
                <p className="mt-2 text-xs text-[color:var(--color-graphite)]">Any valid-looking UPI ID succeeds in test mode; IDs starting with fail@ decline.</p>
              </div>
            )}
          </section>
        </div>

        {/* Summary */}
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="paper-card p-5">
            <h2 className="text-xl">Order summary</h2>
            <ul className="mt-4 space-y-3" data-testid="checkout-lines">
              {cart.lines.map((l) => {
                const p = priceLine(l.unitPrice, l.quantity);
                return (
                  <li key={l.productId} className="flex gap-3 text-sm">
                    <span className="relative h-14 w-14 shrink-0 overflow-hidden rounded-[10px] bg-[color:var(--color-linen)]">
                      <ProductImage src={l.imageUrl} alt="" sizes="56px" />
                      <span className="absolute -right-0 -top-0 grid h-5 min-w-5 place-items-center rounded-bl-[8px] bg-[color:var(--color-ink)] px-1 text-[10px] font-bold text-white" data-tabular>
                        {l.quantity}
                      </span>
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="line-clamp-2 font-medium leading-snug">{l.name}</span>
                      {p.bulkApplied && <span className="highlight mt-1 inline-block text-xs font-semibold">10% bulk −{formatINR(p.discount)}</span>}
                    </span>
                    <span className="text-right" data-tabular>
                      {p.bulkApplied && <span className="block text-xs text-[color:var(--color-faint)] line-through">{formatINR(p.gross)}</span>}
                      <span className="font-semibold">{formatINR(p.total)}</span>
                    </span>
                  </li>
                );
              })}
            </ul>
            <TotalsRows className="mt-5 border-t border-[color:var(--color-ink)]/10 pt-4" />
            {formError && (
              <p role="alert" className="mt-4 rounded-[12px] bg-[color:var(--color-danger)]/8 p-3 text-sm text-[color:var(--color-danger)]" data-testid="checkout-error">
                {formError}
              </p>
            )}
            <button className="btn btn-primary mt-5 w-full !py-4 text-base" disabled={placing} data-testid="place-order">
              {placing ? <Loader2 size={18} className="animate-spin" /> : <Lock size={16} />}
              {placing ? "Processing test payment…" : `Place order · pay ${formatINR(totals.total)} (test)`}
            </button>
            <p className="mt-3 text-center text-xs text-[color:var(--color-graphite)]">Stock is reserved the moment you place the order.</p>
          </div>
        </aside>
      </div>
    </form>
  );
}
