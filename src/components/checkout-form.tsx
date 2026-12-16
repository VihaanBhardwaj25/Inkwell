"use client";

import clsx from "clsx";
import {
  ChevronDown,
  ChevronRight,
  CircleAlert,
  CircleCheck,
  CreditCard,
  FlaskConical,
  Loader2,
  LocateFixed,
  Lock,
  MapPinOff,
  ShoppingBag,
  Smartphone,
} from "lucide-react";
import { AnimatePresence, motion, MotionConfig } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { placeOrder } from "@/app/actions/orders";
import { INDIAN_STATES, matchState } from "@/lib/india";
import { formatINR } from "@/lib/money";
import { formatCardNumber, formatExpiry, TEST_CARDS } from "@/lib/payment";
import { priceLine } from "@/lib/pricing";
import { TotalsRows } from "./cart-drawer";
import { Field, SelectField } from "./checkout-fields";
import { NameLabelEditor } from "./name-label";
import { ProductImage } from "./product-image";
import { useCart } from "./providers";
import { Container } from "./section";

type Address = { fullName: string; phone: string; addressLine1: string; addressLine2: string; city: string; state: string; pincode: string };
type SavedAddress = Address & { id: number; label: string; isDefault: boolean };
type SavedPayment = { id: number; type: "card" | "upi"; label: string; detail: string; expired: boolean; isDefault: boolean };
type GeoState = { status: "idle" | "locating" | "looking-up" | "done" | "denied" | "error"; message?: string };

const EASE = [0.22, 1, 0.36, 1] as const;

export function CheckoutForm({
  defaults,
  hasSaved,
  savedAddresses = [],
  savedPayments = [],
}: {
  defaults: Address;
  hasSaved: boolean;
  savedAddresses?: SavedAddress[];
  savedPayments?: SavedPayment[];
}) {
  const router = useRouter();
  const { cart, totals } = useCart();
  const [addr, setAddr] = useState<Address>(defaults);
  const [addrChoice, setAddrChoice] = useState<number | "new">(savedAddresses[0]?.id ?? "new");
  const [saveAddr, setSaveAddr] = useState(true);
  const usable = savedPayments.filter((m) => !m.expired);
  const [savedPay, setSavedPay] = useState<number | null>(usable[0]?.id ?? null);
  const [savedCvc, setSavedCvc] = useState("");
  const [savePay, setSavePay] = useState(false);
  const chooseAddress = (choice: number | "new") => {
    setAddrChoice(choice);
    const a = savedAddresses.find((x) => x.id === choice);
    setAddr(a ? { fullName: a.fullName, phone: a.phone, addressLine1: a.addressLine1, addressLine2: a.addressLine2, city: a.city, state: a.state, pincode: a.pincode } : { ...addr, addressLine1: "", addressLine2: "", city: "", state: "", pincode: "" });
    setFlash(new Set(["fullName", "phone", "addressLine1", "addressLine2", "city", "state", "pincode"]));
  };
  const [method, setMethod] = useState<"card" | "upi">("card");
  const [card, setCard] = useState({ cardName: "", cardNumber: "", expiry: "", cvc: "" });
  const [upiId, setUpiId] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [placing, setPlacing] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [geo, setGeo] = useState<GeoState>({ status: "idle" });
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [flash, setFlash] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (!flash.size) return;
    const t = setTimeout(() => setFlash(new Set()), 1600);
    return () => clearTimeout(t);
  }, [flash]);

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
          setFlash(new Set(["city", "state", "pincode", "addressLine2"]));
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
      payment: savedPay !== null ? { method: "saved", id: savedPay, cvc: savedCvc } : method === "card" ? { method: "card", ...card } : { method: "upi", upiId },
      saveAddress: addrChoice === "new" && saveAddr,
      savePayment: savedPay === null && savePay,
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
      <Container className="flex flex-col items-center py-16 text-center sm:py-24">
        <span className="grid h-20 w-20 place-items-center rounded-full bg-tile">
          <ShoppingBag size={32} strokeWidth={1.5} className="text-ink-2" />
        </span>
        <h1 className="t-headline mt-7">Your cart is empty.</h1>
        <p className="t-lead mx-auto mt-3 max-w-[520px]">Add a few things first, or let the AI Kit Builder put a kit together for you.</p>
        <Link href="/shop" className="btn btn-primary btn-lg mt-9 min-h-[52px] min-w-[220px]">
          Browse the shop
        </Link>
      </Container>
    );
  }

  const geoBusy = geo.status === "locating" || geo.status === "looking-up";

  return (
    <MotionConfig reducedMotion="user">
      <form onSubmit={submit} className="pb-40 pt-8 sm:pt-12 lg:pb-28" noValidate data-testid="checkout-form">
        <Container>
          <motion.header initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: EASE }}>
            <h1 className="t-headline">Checkout</h1>
            <div className="mt-4 flex items-start gap-3 rounded-[16px] bg-tile px-4 py-3 sm:inline-flex sm:items-center sm:rounded-full sm:py-2.5 sm:pl-4 sm:pr-5">
              <FlaskConical size={16} strokeWidth={2} className="mt-[2px] shrink-0 text-accent-deep sm:mt-0" aria-hidden />
              <p className="t-small">
                <span className="font-semibold">Test checkout.</span>{" "}
                <span className="text-ink-2">Payments are simulated — no real money is charged.</span>
              </p>
            </div>
          </motion.header>

          <div className="mt-7 grid items-start gap-x-12 gap-y-10 sm:mt-10 lg:grid-cols-[minmax(0,1fr)_400px]">
            {/* Order summary: collapsible on top for phones, sticky column on desktop */}
            <aside className="lg:sticky lg:top-[76px] lg:order-2" aria-label="Order summary">
              <div className="card rounded-[24px] lg:rounded-[28px]">
                <button
                  type="button"
                  onClick={() => setSummaryOpen((o) => !o)}
                  className="flex min-h-[60px] w-full items-center justify-between gap-4 px-5 text-left lg:hidden"
                  aria-expanded={summaryOpen}
                  aria-controls="checkout-summary"
                  data-testid="summary-toggle"
                >
                  <span className="flex items-center gap-2.5 text-[15px] font-medium text-link">
                    <ShoppingBag size={17} strokeWidth={1.8} aria-hidden />
                    {summaryOpen ? "Hide" : "Show"} order summary
                    <ChevronDown size={16} strokeWidth={2.2} className={clsx("transition-transform duration-300", summaryOpen && "rotate-180")} aria-hidden />
                  </span>
                  <span className="text-[17px] font-semibold tracking-[-0.02em]" data-tabular>
                    {formatINR(totals.total)}
                  </span>
                </button>

                <div
                  id="checkout-summary"
                  className={clsx(
                    "grid transition-[grid-template-rows] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] lg:grid-rows-[1fr]",
                    summaryOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
                  )}
                >
                  <div className="min-h-0 overflow-hidden">
                    <div className="border-t border-hair px-5 pb-5 pt-2 lg:border-0 lg:px-7 lg:pb-6 lg:pt-7">
                      <div className="hidden items-baseline justify-between lg:flex">
                        <h2 className="text-[21px] font-semibold tracking-[-0.022em]">Order summary</h2>
                        <Link href="/cart" className="link t-small">
                          Edit cart
                        </Link>
                      </div>
                      <ul
                        className="no-scrollbar -mx-1 mt-1 divide-y divide-hair px-1 lg:mt-3 lg:max-h-[min(36vh,348px)] lg:overflow-y-auto lg:pb-4 lg:[mask-image:linear-gradient(to_bottom,transparent,#000_14px,#000_calc(100%-32px),transparent)]"
                        data-testid="checkout-lines"
                      >
                        {cart.lines.map((l) => (
                          <SummaryLine key={l.productId} name={l.name} imageUrl={l.imageUrl} unitPrice={l.unitPrice} quantity={l.quantity} />
                        ))}
                      </ul>
                      <TotalsRows className="mt-4 border-t border-hair pt-4" />
                    </div>
                  </div>
                </div>

                {/* One place-order control: a frosted bottom bar on phones, inline on desktop */}
                <div className="max-lg:fixed max-lg:inset-x-0 max-lg:bottom-0 max-lg:z-40 max-lg:border-t max-lg:border-hair max-lg:bg-paper/80 max-lg:px-5 max-lg:pb-[calc(12px+env(safe-area-inset-bottom))] max-lg:pt-3 max-lg:backdrop-blur-2xl max-lg:backdrop-saturate-[1.8] lg:px-7 lg:pb-7">
                  <AnimatePresence initial={false}>
                    {formError && (
                      <motion.p
                        key="err"
                        role="alert"
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.35, ease: EASE }}
                        className="overflow-hidden"
                        data-testid="checkout-error"
                      >
                        <span className="mb-3 flex items-start gap-2 rounded-[12px] bg-danger/[0.06] px-3.5 py-2.5 text-[14px] leading-snug text-danger">
                          <CircleAlert size={16} strokeWidth={2.2} className="mt-[1px] shrink-0" aria-hidden />
                          {formError}
                        </span>
                      </motion.p>
                    )}
                  </AnimatePresence>
                  <div className="mx-auto flex max-w-[640px] items-center gap-4 lg:block">
                    <div className="min-w-0 lg:hidden" data-tabular>
                      <p className="text-[12px] leading-tight text-ink-2">Total</p>
                      <p className="text-[19px] font-semibold leading-tight tracking-[-0.022em]">{formatINR(totals.total)}</p>
                    </div>
                    <button
                      type="submit"
                      className="btn btn-primary min-h-[50px] flex-1 lg:min-h-[56px] lg:w-full"
                      disabled={placing}
                      aria-busy={placing}
                      data-testid="place-order"
                    >
                      {placing ? <Loader2 size={18} className="animate-spin" aria-hidden /> : <Lock size={16} strokeWidth={2.2} aria-hidden />}
                      {placing ? "Processing…" : "Place order"}
                    </button>
                  </div>
                  <p className="t-micro mt-3 hidden text-center text-ink-3 lg:block">Test payment, nothing is charged. Stock is reserved when you place your order.</p>
                </div>
              </div>
            </aside>

            <div className="min-w-0 space-y-12 lg:order-1 lg:space-y-14">
              {/* 1. Shipping */}
              <Step n={1} title="Where should we send your order?" id="ship-h">
                <div className="card rounded-[28px] p-5 sm:p-8">
                  {savedAddresses.length > 0 && (
                    <div className="mb-5" role="radiogroup" aria-label="Saved addresses">
                      <p className="mb-2.5 text-[14px] font-medium text-ink-2">Your addresses</p>
                      <div className="grid gap-2.5 sm:grid-cols-2">
                        {savedAddresses.map((a) => (
                          <button
                            key={a.id}
                            type="button"
                            role="radio"
                            aria-checked={addrChoice === a.id}
                            onClick={() => chooseAddress(a.id)}
                            className={clsx(
                              "rounded-[16px] p-3.5 text-left transition",
                              addrChoice === a.id ? "bg-royal-tint/70 shadow-[inset_0_0_0_1.5px_var(--color-royal)]" : "bg-tile hover:bg-tile-2",
                            )}
                            data-testid="saved-address"
                          >
                            <span className="flex items-center gap-2 text-[14px] font-semibold">
                              {a.label}
                              {a.isDefault && <span className="rounded-full bg-paper px-1.5 text-[11px] font-semibold text-ink-2">Default</span>}
                            </span>
                            <span className="mt-0.5 block truncate text-[13px] text-ink-2">
                              {a.addressLine1}, {a.city} {a.pincode}
                            </span>
                          </button>
                        ))}
                        <button
                          type="button"
                          role="radio"
                          aria-checked={addrChoice === "new"}
                          onClick={() => chooseAddress("new")}
                          className={clsx(
                            "rounded-[16px] p-3.5 text-left text-[14px] font-semibold transition",
                            addrChoice === "new" ? "bg-royal-tint/70 shadow-[inset_0_0_0_1.5px_var(--color-royal)]" : "bg-tile hover:bg-tile-2",
                          )}
                          data-testid="new-address"
                        >
                          + New address
                          <span className="mt-0.5 block text-[13px] font-normal text-ink-2">Deliver somewhere else</span>
                        </button>
                      </div>
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={useMyLocation}
                    disabled={geoBusy}
                    className="group flex min-h-[68px] w-full items-center gap-4 rounded-[18px] bg-tile px-4 py-3 text-left transition-colors duration-200 hover:bg-tile-2 disabled:cursor-progress"
                    data-testid="use-location"
                  >
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-paper text-accent-deep shadow-[0_1px_2px_rgb(0_0_0/0.06),0_0_0_0.5px_rgb(0_0_0/0.05)]">
                      {geoBusy ? (
                        <Loader2 size={18} className="animate-spin" aria-hidden />
                      ) : geo.status === "done" ? (
                        <CircleCheck size={19} strokeWidth={2} className="text-success" aria-hidden />
                      ) : (
                        <LocateFixed size={18} strokeWidth={2} aria-hidden />
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[15px] font-semibold tracking-[-0.012em]">
                        {geo.status === "locating" ? "Finding you…" : geo.status === "looking-up" ? "Looking up your address…" : "Use my location"}
                      </span>
                      <span className="t-small block text-ink-2">
                        {geo.status === "done" ? "Tap to look up again." : "Fill in city, state and PIN code automatically."}
                      </span>
                    </span>
                    <ChevronRight size={18} className="shrink-0 text-ink-3 transition-transform group-hover:translate-x-0.5" aria-hidden />
                  </button>

                  <AnimatePresence initial={false}>
                    {geo.message && (
                      <motion.div
                        key={geo.status}
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.4, ease: EASE }}
                        className="overflow-hidden"
                      >
                        <p
                          role="status"
                          className={clsx(
                            "mt-3 flex items-start gap-2.5 rounded-[14px] px-4 py-3 text-[14px] leading-snug",
                            geo.status === "done" ? "bg-success/[0.07] text-ink" : "bg-warning/[0.07] text-ink",
                          )}
                          data-testid="geo-status"
                        >
                          {geo.status === "done" ? (
                            <CircleCheck size={17} strokeWidth={2} className="mt-[1px] shrink-0 text-success" aria-hidden />
                          ) : (
                            <MapPinOff size={17} strokeWidth={2} className="mt-[1px] shrink-0 text-warning" aria-hidden />
                          )}
                          {geo.message}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {hasSaved && <p className="t-small mt-5 text-ink-3">We&apos;ve filled this in from your last order.</p>}

                  <div className={clsx("grid grid-cols-2 gap-3", hasSaved ? "mt-3" : "mt-5")}>
                    <Field id="fullName" label="Full name" className="col-span-2 sm:col-span-1" autoComplete="name" value={addr.fullName} onChange={set("fullName")} error={errors.fullName} />
                    <Field
                      id="phone"
                      label="Mobile number"
                      prefix="+91"
                      className="col-span-2 sm:col-span-1"
                      inputMode="tel"
                      autoComplete="tel-national"
                      value={addr.phone}
                      onChange={set("phone")}
                      error={errors.phone}
                      data-testid="addr-phone"
                    />
                    <Field
                      id="addressLine1"
                      label="Flat, house no., building, street"
                      className="col-span-2"
                      autoComplete="address-line1"
                      value={addr.addressLine1}
                      onChange={set("addressLine1")}
                      error={errors.addressLine1}
                      data-testid="addr-line1"
                    />
                    <Field
                      id="addressLine2"
                      label="Area, locality or landmark (optional)"
                      className="col-span-2"
                      autoComplete="address-line2"
                      value={addr.addressLine2}
                      onChange={set("addressLine2")}
                      flash={flash.has("addressLine2")}
                    />
                    <Field
                      id="city"
                      label="City"
                      className="col-span-1"
                      autoComplete="address-level2"
                      value={addr.city}
                      onChange={set("city")}
                      error={errors.city}
                      flash={flash.has("city")}
                      data-testid="addr-city"
                    />
                    <Field
                      id="pincode"
                      label="PIN code"
                      className="col-span-1"
                      inputMode="numeric"
                      maxLength={6}
                      autoComplete="postal-code"
                      value={addr.pincode}
                      onChange={set("pincode")}
                      error={errors.pincode}
                      flash={flash.has("pincode")}
                      data-tabular
                      data-testid="addr-pincode"
                    />
                    <SelectField
                      id="state"
                      label="State"
                      className="col-span-2"
                      autoComplete="address-level1"
                      value={addr.state}
                      onChange={set("state")}
                      error={errors.state}
                      flash={flash.has("state")}
                      data-testid="addr-state"
                    >
                      <option value="">Choose a state</option>
                      {addr.state && !INDIAN_STATES.includes(addr.state) && <option value={addr.state}>{addr.state}</option>}
                      {INDIAN_STATES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </SelectField>
                  </div>
                  {addrChoice === "new" && (
                    <label className="mt-4 flex items-center gap-2.5 text-[15px] text-ink">
                      <input type="checkbox" className="h-4 w-4 accent-[var(--color-accent)]" checked={saveAddr} onChange={(e) => setSaveAddr(e.target.checked)} data-testid="save-address" />
                      Save this address to my account
                    </label>
                  )}
                </div>
              </Step>

              {/* 2. Name labels */}
              <Step n={2} title="Personalise with name labels." id="label-h" lead="Optional. One name, printed on every sticker.">
                <NameLabelEditor variant="page" />
              </Step>

              {/* 3. Payment */}
              <Step n={3} title="How would you like to pay?" id="pay-h">
                <div className="card rounded-[28px] p-5 sm:p-8">
                  {savedPayments.length > 0 && (
                    <div className="mb-5" role="radiogroup" aria-label="Saved payment methods">
                      <p className="mb-2.5 text-[14px] font-medium text-ink-2">Saved payment methods</p>
                      <div className="space-y-2">
                        {savedPayments.map((m) => (
                          <div key={m.id}>
                            <button
                              type="button"
                              role="radio"
                              aria-checked={savedPay === m.id}
                              disabled={m.expired}
                              onClick={() => {
                                setSavedPay(m.id);
                                setSavedCvc("");
                              }}
                              className={clsx(
                                "flex w-full items-center gap-3 rounded-[16px] p-3.5 text-left transition disabled:cursor-not-allowed disabled:opacity-50",
                                savedPay === m.id ? "bg-royal-tint/70 shadow-[inset_0_0_0_1.5px_var(--color-royal)]" : "bg-tile hover:bg-tile-2",
                              )}
                              data-testid="saved-payment"
                            >
                              <span className="grid h-9 w-12 shrink-0 place-items-center rounded-[8px] bg-paper text-[11px] font-bold text-royal-deep shadow-[inset_0_0_0_1px_var(--color-hair)]">
                                {m.type === "upi" ? "UPI" : <CreditCard size={18} strokeWidth={1.8} />}
                              </span>
                              <span className="min-w-0 flex-1">
                                <span className="block truncate text-[15px] font-semibold" data-tabular>{m.label}</span>
                                <span className="block text-[13px] text-ink-2">{m.expired ? "Expired" : m.detail}{m.isDefault ? " · Default" : ""}</span>
                              </span>
                            </button>
                            {savedPay === m.id && m.type === "card" && (
                              <Field id="savedCvc" label="CVC for this card" inputMode="numeric" maxLength={4} autoComplete="cc-csc" className="mt-2 max-w-[200px]" value={savedCvc} onChange={(e) => setSavedCvc(e.target.value.replace(/\D/g, ""))} error={errors.savedCvc} data-testid="saved-cvc" />
                            )}
                          </div>
                        ))}
                        <button
                          type="button"
                          role="radio"
                          aria-checked={savedPay === null}
                          onClick={() => setSavedPay(null)}
                          className={clsx(
                            "w-full rounded-[16px] p-3.5 text-left text-[15px] font-semibold transition",
                            savedPay === null ? "bg-royal-tint/70 shadow-[inset_0_0_0_1.5px_var(--color-royal)]" : "bg-tile hover:bg-tile-2",
                          )}
                          data-testid="new-payment"
                        >
                          + Use a new card or UPI ID
                        </button>
                      </div>
                    </div>
                  )}
                  {savedPay === null && (
                  <>
                  <div className="flex flex-col gap-4 rounded-[18px] bg-tile p-4 sm:flex-row sm:items-center sm:justify-between sm:pl-5">
                    <div className="min-w-0">
                      <p className="text-[15px] font-semibold tracking-[-0.012em]">Use the test card</p>
                      <p className="t-small mt-0.5 text-ink-2">
                        <span className="whitespace-nowrap font-medium text-ink" data-tabular>
                          {TEST_CARDS.success}
                        </span>
                        , any future expiry and any CVC.{" "}
                        <span className="whitespace-nowrap" data-tabular>
                          {TEST_CARDS.decline}
                        </span>{" "}
                        always declines.
                      </p>
                    </div>
                    <button
                      type="button"
                      className="btn btn-light btn-sm min-h-[44px] shrink-0 shadow-[0_1px_2px_rgb(0_0_0/0.06),0_0_0_0.5px_rgb(0_0_0/0.06)]"
                      onClick={() => {
                        setMethod("card");
                        setCard({ cardName: addr.fullName || "Test Shopper", cardNumber: TEST_CARDS.success, expiry: "12/29", cvc: "123" });
                      }}
                      data-testid="fill-test-card"
                    >
                      Fill in the test card
                    </button>
                  </div>

                  <Segmented value={method} onChange={setMethod} />

                  <AnimatePresence mode="wait" initial={false}>
                    {method === "card" ? (
                      <motion.div
                        key="card"
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        transition={{ duration: 0.28, ease: EASE }}
                        className="mt-5 grid grid-cols-2 gap-3"
                      >
                        <Field
                          id="cardNumber"
                          label="Card number"
                          className="col-span-2"
                          inputMode="numeric"
                          autoComplete="cc-number"
                          value={card.cardNumber}
                          onChange={(e) => setCard((c) => ({ ...c, cardNumber: formatCardNumber(e.target.value) }))}
                          error={errors.cardNumber}
                          suffix={<CreditCard size={20} strokeWidth={1.7} />}
                          data-tabular
                        />
                        <Field
                          id="cardName"
                          label="Name on card"
                          className="col-span-2"
                          autoComplete="cc-name"
                          value={card.cardName}
                          onChange={(e) => setCard((c) => ({ ...c, cardName: e.target.value }))}
                          error={errors.cardName}
                        />
                        <Field
                          id="expiry"
                          label="Expiry MM/YY"
                          inputMode="numeric"
                          autoComplete="cc-exp"
                          value={card.expiry}
                          onChange={(e) => setCard((c) => ({ ...c, expiry: formatExpiry(e.target.value) }))}
                          error={errors.expiry}
                          data-tabular
                        />
                        <Field
                          id="cvc"
                          label="CVC"
                          inputMode="numeric"
                          autoComplete="cc-csc"
                          maxLength={4}
                          value={card.cvc}
                          onChange={(e) => setCard((c) => ({ ...c, cvc: e.target.value.replace(/\D/g, "") }))}
                          error={errors.cvc}
                          data-tabular
                        />
                      </motion.div>
                    ) : (
                      <motion.div
                        key="upi"
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        transition={{ duration: 0.28, ease: EASE }}
                        className="mt-5"
                      >
                        <Field id="upi" label="UPI ID" autoComplete="off" autoCapitalize="none" value={upiId} onChange={(e) => setUpiId(e.target.value.trim())} error={errors.upiId} />
                        <p className="t-small mt-2.5 text-ink-3">Any valid-looking UPI ID succeeds in test mode. IDs starting with fail@ decline.</p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                  <label className="mt-4 flex items-center gap-2.5 text-[15px] text-ink">
                    <input type="checkbox" className="h-4 w-4 accent-[var(--color-accent)]" checked={savePay} onChange={(e) => setSavePay(e.target.checked)} data-testid="save-payment" />
                    Save {method === "card" ? "this card" : "this UPI ID"} for next time <span className="text-ink-3">(last four digits only)</span>
                  </label>
                  </>
                  )}
                </div>
              </Step>
            </div>
          </div>
        </Container>

        <ProcessingOverlay show={placing} />
      </form>
    </MotionConfig>
  );
}

function Step({ n, title, lead, id, children }: { n: number; title: string; lead?: string; id: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id}>
      <p className="t-small font-medium text-ink-3">Step {n} of 3</p>
      <h2 id={id} className="t-title mt-1">
        {title}
      </h2>
      {lead && <p className="mt-1.5 text-[17px] text-ink-2">{lead}</p>}
      <div className="mt-5">{children}</div>
    </section>
  );
}

function SummaryLine({ name, imageUrl, unitPrice, quantity }: { name: string; imageUrl: string; unitPrice: number; quantity: number }) {
  const p = priceLine(unitPrice, quantity);
  return (
    <li className="flex items-center gap-3.5 py-3">
      <span className="relative shrink-0">
        <span className="relative block h-14 w-14 overflow-hidden rounded-[12px] bg-tile">
          <ProductImage src={imageUrl} alt="" sizes="56px" />
        </span>
        <span
          className="absolute -right-1.5 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-ink/85 px-1.5 text-[11px] font-semibold text-white ring-2 ring-white"
          data-tabular
          aria-label={`Quantity ${quantity}`}
        >
          {quantity}
        </span>
      </span>
      <span className="min-w-0 flex-1">
        <span className="line-clamp-2 text-[14px] font-medium leading-snug tracking-[-0.008em]">{name}</span>
        {p.bulkApplied ? (
          <span className="mt-0.5 block text-[12px] font-medium text-success" data-tabular>
            10% bulk savings −{formatINR(p.discount)}
          </span>
        ) : (
          <span className="mt-0.5 block text-[12px] text-ink-3" data-tabular>
            {formatINR(unitPrice)} each
          </span>
        )}
      </span>
      <span className="shrink-0 text-right text-[14px]" data-tabular>
        {p.bulkApplied && <span className="block text-[12px] text-ink-3 line-through">{formatINR(p.gross)}</span>}
        <span className="font-semibold">{formatINR(p.total)}</span>
      </span>
    </li>
  );
}

function Segmented({ value, onChange }: { value: "card" | "upi"; onChange: (v: "card" | "upi") => void }) {
  const opts = [
    ["card", "Card", CreditCard],
    ["upi", "UPI", Smartphone],
  ] as const;
  return (
    <div role="tablist" aria-label="Payment method" className="mt-6 grid grid-cols-2 rounded-[14px] bg-tile p-1">
      {opts.map(([m, label, Icon]) => {
        const active = value === m;
        return (
          <button
            key={m}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(m)}
            className={clsx(
              "relative z-[1] flex h-11 items-center justify-center gap-2 rounded-[10px] text-[15px] font-medium transition-colors duration-200",
              active ? "text-ink" : "text-ink-2 hover:text-ink",
            )}
          >
            {active && (
              <motion.span
                layoutId="pay-method-thumb"
                className="absolute inset-0 -z-[1] rounded-[10px] bg-paper shadow-[0_1px_3px_rgb(0_0_0/0.1),0_0_0_0.5px_rgb(0_0_0/0.04)]"
                transition={{ type: "spring", stiffness: 420, damping: 36 }}
              />
            )}
            <Icon size={17} strokeWidth={1.9} aria-hidden />
            {label}
          </button>
        );
      })}
    </div>
  );
}

function ProcessingOverlay({ show }: { show: boolean }) {
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          key="processing"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
          className="fixed inset-0 z-[55] grid place-items-center bg-paper/45 p-6 backdrop-blur-[6px]"
          role="status"
          aria-live="polite"
        >
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ type: "spring", stiffness: 380, damping: 32, delay: 0.05 }}
            className="glass-strong flex w-full max-w-[320px] flex-col items-center rounded-[28px] px-8 py-9 text-center shadow-float"
          >
            <svg width="44" height="44" viewBox="0 0 44 44" className="animate-spin [animation-duration:900ms]" aria-hidden>
              <circle cx="22" cy="22" r="19" fill="none" stroke="rgb(0 0 0 / 0.08)" strokeWidth="3.5" />
              <path d="M22 3a19 19 0 0 1 19 19" fill="none" stroke="var(--color-accent)" strokeWidth="3.5" strokeLinecap="round" />
            </svg>
            <p className="mt-5 text-[19px] font-semibold tracking-[-0.02em]">Processing payment</p>
            <p className="t-small mt-1 text-ink-2">This is a test payment. Nothing is charged.</p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
