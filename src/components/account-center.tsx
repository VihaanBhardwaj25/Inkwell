"use client";

import clsx from "clsx";
import { Camera, Check, CreditCard, Home, KeyRound, Mail, MapPin, Pencil, Phone, Plus, ShieldAlert, Smartphone, Star, Trash2, UserRound } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition, type ReactNode } from "react";
import { toast } from "sonner";
import {
  addCard,
  addEmail,
  addPhone,
  addUpi,
  changePassword,
  changeSignInEmail,
  deleteAccount,
  deleteAddress,
  deletePaymentMethod,
  removeAvatar,
  removeEmail,
  removePhone,
  saveAddress,
  setDefaultAddress,
  setDefaultPayment,
  setDefaultPhone,
  updateName,
  uploadAvatar,
} from "@/app/actions/account";
import { formatPhone } from "@/lib/address";
import { INDIAN_STATES } from "@/lib/india";
import { formatCardNumber, formatExpiry } from "@/lib/payment";
import { Avatar } from "./avatar";
import { Field, SelectField } from "./checkout-fields";
import { Modal } from "./ui";

type User = { id: string; name: string; email: string; role: "user" | "admin"; avatarVersion: number; memberSince: string | null };
type Email = { id: number; email: string };
type PhoneRow = { id: number; label: string; number: string; isDefault: boolean };
type Address = { id: number; label: string; fullName: string; phone: string; addressLine1: string; addressLine2: string; city: string; state: string; pincode: string; isDefault: boolean };
type Payment = { id: number; type: "card" | "upi"; brand: string | null; last4: string | null; expMonth: number | null; expYear: number | null; holderName: string | null; upiId: string | null; isDefault: boolean };
type Res = { ok: boolean; message?: string; error?: string; fieldErrors?: Record<string, string> };

const SECTIONS = [
  { id: "profile", label: "Profile", icon: UserRound },
  { id: "security", label: "Sign-in & security", icon: KeyRound },
  { id: "emails", label: "Emails", icon: Mail },
  { id: "phones", label: "Phone numbers", icon: Phone },
  { id: "addresses", label: "Addresses", icon: MapPin },
  { id: "payments", label: "Payment methods", icon: CreditCard },
];

/** Runs an action, toasts the outcome and hands field errors back. */
function useAction() {
  const [pending, start] = useTransition();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const run = (fn: () => Promise<Res>, onOk?: () => void) =>
    start(async () => {
      const res = await fn().catch(() => ({ ok: false, error: "Couldn't reach InkWell. Check your connection." }) as Res);
      setErrors(res.fieldErrors ?? {});
      if (res.ok) {
        if (res.message) toast.success(res.message);
        onOk?.();
      } else if (!res.fieldErrors) toast.error(res.error ?? "Something went wrong.");
    });
  return { pending, errors, setErrors, run };
}

export function AccountCenter({ user, emails, phones, addresses, payments }: { user: User; emails: Email[]; phones: PhoneRow[]; addresses: Address[]; payments: Payment[] }) {
  const since = user.memberSince ? new Intl.DateTimeFormat("en-IN", { month: "long", year: "numeric" }).format(new Date(user.memberSince)) : null;
  return (
    <div className="mx-auto w-full max-w-[1240px] px-5 pb-10 pt-10 sm:px-6 sm:pt-16">
      <header className="flex items-center gap-5">
        <Avatar user={user} size={64} className="ring-4 ring-white shadow-[var(--shadow-card)]" />
        <div className="min-w-0">
          <h1 className="t-headline truncate">{user.name}</h1>
          <p className="mt-1 truncate text-[15px] text-ink-2">
            {user.email}
            {since && <span className="hidden sm:inline"> · Member since {since}</span>}
          </p>
        </div>
      </header>

      <nav aria-label="Account sections" className="no-scrollbar -mx-5 mt-8 flex gap-2 overflow-x-auto px-5 lg:hidden">
        {SECTIONS.map((s) => (
          <a key={s.id} href={`#${s.id}`} className="pill shrink-0">
            {s.label}
          </a>
        ))}
      </nav>

      <div className="mt-8 grid gap-10 lg:mt-12 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-16">
        <nav aria-label="Account sections" className="hidden lg:block">
          <ul className="sticky top-[84px] space-y-0.5">
            {SECTIONS.map((s) => (
              <li key={s.id}>
                <a href={`#${s.id}`} className="flex items-center gap-3 rounded-[12px] px-3 py-2.5 text-[15px] text-ink transition-colors hover:bg-black/[0.04]">
                  <s.icon size={17} strokeWidth={1.9} className="text-ink-2" aria-hidden /> {s.label}
                </a>
              </li>
            ))}
            {user.role !== "admin" && (
              <li>
                <a href="#delete" className="flex items-center gap-3 rounded-[12px] px-3 py-2.5 text-[15px] text-danger transition-colors hover:bg-danger/[0.05]">
                  <ShieldAlert size={17} strokeWidth={1.9} aria-hidden /> Delete account
                </a>
              </li>
            )}
          </ul>
        </nav>

        <div className="min-w-0 space-y-6">
          <ProfileSection user={user} />
          <SecuritySection user={user} />
          <EmailsSection user={user} emails={emails} />
          <PhonesSection phones={phones} />
          <AddressesSection addresses={addresses} userName={user.name} defaultPhone={phones.find((p) => p.isDefault)?.number ?? ""} />
          <PaymentsSection payments={payments} />
          {user.role !== "admin" && <DeleteSection />}
        </div>
      </div>
    </div>
  );
}

function Card({ id, title, lead, icon: Icon, children, action }: { id: string; title: string; lead?: string; icon: typeof UserRound; children: ReactNode; action?: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-24 rounded-[28px] bg-white p-6 shadow-[inset_0_0_0_1px_var(--color-hair)] sm:p-8" data-testid={`account-${id}`}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-royal-tint text-royal-deep">
            <Icon size={19} strokeWidth={1.9} aria-hidden />
          </span>
          <div>
            <h2 id={`${id}-title`} className="text-[21px] font-semibold tracking-[-0.02em]">
              {title}
            </h2>
            {lead && <p className="mt-0.5 text-[14px] text-ink-2">{lead}</p>}
          </div>
        </div>
        {action}
      </div>
      <div className="mt-6">{children}</div>
    </section>
  );
}

function Row({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={clsx("flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-hair py-4 first:border-t-0 first:pt-0", className)}>{children}</div>;
}

function DefaultBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-leaf-tint px-2 py-0.5 text-[12px] font-semibold text-leaf-deep">
      <Check size={12} strokeWidth={3} aria-hidden /> Default
    </span>
  );
}

function IconAction({ label, onClick, danger, disabled, children, testId }: { label: string; onClick: () => void; danger?: boolean; disabled?: boolean; children: ReactNode; testId?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      data-testid={testId}
      className={clsx(
        "grid h-9 w-9 place-items-center rounded-full transition disabled:opacity-40",
        danger ? "text-danger hover:bg-danger/[0.08]" : "text-ink-2 hover:bg-black/[0.05] hover:text-ink",
      )}
    >
      {children}
    </button>
  );
}

/* ------------------------------------------------------------------------------------------ */

/** Downscale big phone photos in the browser before upload; the server re-encodes to 256 px WebP. */
async function shrink(file: File): Promise<Blob> {
  if (file.size < 900_000 || !/^image\/(jpeg|png|webp)$/.test(file.type)) return file;
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, 1024 / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  return new Promise((res) => canvas.toBlob((b) => res(b ?? file), "image/jpeg", 0.88));
}

function ProfileSection({ user }: { user: User }) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState(user.name);
  const { pending, errors, run } = useAction();
  const [uploading, setUploading] = useState(false);

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("avatar", await shrink(file), file.name);
      const res = await uploadAvatar(fd);
      if (res.ok) {
        toast.success(res.message ?? "Profile picture updated");
        router.refresh();
      } else toast.error(res.error);
    } catch {
      toast.error("That upload didn't work. Try a smaller picture.");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  return (
    <Card id="profile" title="Profile" lead="Your picture and name appear on your account and reviews." icon={UserRound}>
      <div className="flex flex-col gap-8 sm:flex-row sm:items-start">
        <div className="flex items-center gap-4 sm:flex-col sm:items-center">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="group relative rounded-full focus-visible:outline-offset-4"
            aria-label="Change profile picture"
            disabled={uploading}
          >
            <Avatar user={user} size={104} className={clsx("transition", uploading && "opacity-50")} />
            <span className="absolute inset-0 grid place-items-center rounded-full bg-night/45 text-white opacity-0 transition group-hover:opacity-100 group-focus-visible:opacity-100">
              <Camera size={22} aria-hidden />
            </span>
            {uploading && <span className="absolute inset-0 grid place-items-center"><span className="h-7 w-7 animate-spin rounded-full border-[3px] border-white/40 border-t-white" /></span>}
          </button>
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif,image/heic,image/heif" className="sr-only" data-testid="avatar-input" onChange={(e) => onFile(e.target.files?.[0])} />
          <div className="flex flex-col gap-1 sm:items-center">
            <button type="button" className="link text-[15px] font-medium" onClick={() => fileRef.current?.click()} disabled={uploading}>
              {user.avatarVersion ? "Change picture" : "Add a picture"}
            </button>
            {user.avatarVersion > 0 && (
              <button type="button" className="text-[14px] text-ink-2 hover:text-danger" onClick={() => run(removeAvatar, () => router.refresh())} disabled={pending}>
                Remove
              </button>
            )}
          </div>
        </div>
        <form
          className="flex-1 space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            run(() => updateName(name), () => router.refresh());
          }}
        >
          <Field id="acc-name" label="Full name" value={name} onChange={(e) => setName(e.target.value)} error={errors.name} autoComplete="name" data-testid="acc-name" />
          <Field id="acc-email-ro" label="Sign-in email" value={user.email} readOnly className="opacity-70" />
          <button className="btn btn-primary" disabled={pending || name.trim() === user.name} data-testid="acc-name-save">
            Save name
          </button>
        </form>
      </div>
    </Card>
  );
}

function SecuritySection({ user }: { user: User }) {
  const router = useRouter();
  const [mode, setMode] = useState<"none" | "email" | "password">("none");
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const { pending, errors, setErrors, run } = useAction();
  const close = () => {
    setMode("none");
    setEmail("");
    setPw("");
    setCurrent("");
    setNext("");
    setErrors({});
  };
  return (
    <Card id="security" title="Sign-in & security" lead="Changes here are confirmed with your current password, and we email you about them." icon={KeyRound}>
      <Row>
        <div className="min-w-0 flex-1">
          <p className="text-[15px] font-semibold">Sign-in email</p>
          <p className="truncate text-[15px] text-ink-2">{user.email}</p>
        </div>
        {mode !== "email" && (
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setMode("email")} data-testid="change-email">
            Change
          </button>
        )}
        {mode === "email" && (
          <form
            className="grid w-full gap-3 pt-2 sm:grid-cols-2"
            onSubmit={(e) => {
              e.preventDefault();
              run(() => changeSignInEmail({ email, password: pw }), () => {
                close();
                router.refresh();
              });
            }}
          >
            <Field id="new-email" label="New sign-in email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} error={errors.email} autoComplete="email" />
            <Field id="email-pw" label="Current password" type="password" value={pw} onChange={(e) => setPw(e.target.value)} error={errors.password} autoComplete="current-password" />
            <div className="flex gap-2 sm:col-span-2">
              <button className="btn btn-primary" disabled={pending}>Update email</button>
              <button type="button" className="btn btn-ghost" onClick={close}>Cancel</button>
            </div>
          </form>
        )}
      </Row>
      <Row>
        <div className="min-w-0 flex-1">
          <p className="text-[15px] font-semibold">Password</p>
          <p className="text-[15px] text-ink-2">Changing it signs you out on every other device.</p>
        </div>
        {mode !== "password" && (
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setMode("password")} data-testid="change-password">
            Change
          </button>
        )}
        {mode === "password" && (
          <form
            className="grid w-full gap-3 pt-2 sm:grid-cols-2"
            onSubmit={(e) => {
              e.preventDefault();
              run(() => changePassword({ current, next }), close);
            }}
          >
            <Field id="cur-pw" label="Current password" type="password" value={current} onChange={(e) => setCurrent(e.target.value)} error={errors.current} autoComplete="current-password" />
            <Field id="new-pw" label="New password (8+, a letter and a number)" type="password" value={next} onChange={(e) => setNext(e.target.value)} error={errors.next} autoComplete="new-password" />
            <div className="flex gap-2 sm:col-span-2">
              <button className="btn btn-primary" disabled={pending}>Change password</button>
              <button type="button" className="btn btn-ghost" onClick={close}>Cancel</button>
            </div>
          </form>
        )}
      </Row>
    </Card>
  );
}

function EmailsSection({ user, emails }: { user: User; emails: Email[] }) {
  const [email, setEmail] = useState("");
  const { pending, errors, run } = useAction();
  return (
    <Card id="emails" title="Emails" lead="Order confirmations go to your sign-in email and are copied to any extra emails you add." icon={Mail}>
      <Row>
        <span className="min-w-0 flex-1 truncate text-[15px]">{user.email}</span>
        <span className="rounded-full bg-tile px-2.5 py-0.5 text-[12px] font-semibold text-ink-2">Sign-in</span>
      </Row>
      {emails.map((e) => (
        <Row key={e.id}>
          <span className="min-w-0 flex-1 truncate text-[15px]" data-testid="extra-email">
            {e.email}
          </span>
          <IconAction label={`Remove ${e.email}`} danger onClick={() => run(() => removeEmail(e.id))} disabled={pending}>
            <Trash2 size={17} />
          </IconAction>
        </Row>
      ))}
      <form
        className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-start"
        onSubmit={(e) => {
          e.preventDefault();
          run(() => addEmail(email), () => setEmail(""));
        }}
      >
        <Field id="add-email" label="Add another email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} error={errors.email} className="flex-1" data-testid="add-email" />
        <button className="btn btn-secondary h-14" disabled={pending || !email.trim()} data-testid="add-email-submit">
          <Plus size={17} aria-hidden /> Add email
        </button>
      </form>
    </Card>
  );
}

function PhonesSection({ phones }: { phones: PhoneRow[] }) {
  const [label, setLabel] = useState("Mobile");
  const [number, setNumber] = useState("");
  const { pending, errors, run } = useAction();
  return (
    <Card id="phones" title="Phone numbers" lead="Your default number is filled in at checkout for delivery updates." icon={Phone}>
      {phones.length === 0 && <p className="text-[15px] text-ink-2">No phone numbers yet.</p>}
      {phones.map((p) => (
        <Row key={p.id}>
          <Smartphone size={18} className="text-ink-3" aria-hidden />
          <div className="min-w-0 flex-1">
            <p className="text-[15px] font-medium" data-tabular data-testid="phone-number">
              {formatPhone(p.number)}
            </p>
            <p className="text-[13px] text-ink-2">{p.label}</p>
          </div>
          {p.isDefault ? (
            <DefaultBadge />
          ) : (
            <button type="button" className="text-[14px] font-medium text-link hover:underline" onClick={() => run(() => setDefaultPhone(p.id))} disabled={pending}>
              Make default
            </button>
          )}
          <IconAction label={`Remove ${formatPhone(p.number)}`} danger onClick={() => run(() => removePhone(p.id))} disabled={pending}>
            <Trash2 size={17} />
          </IconAction>
        </Row>
      ))}
      <form
        className="mt-4 grid gap-3 sm:grid-cols-[150px_minmax(0,1fr)_auto] sm:items-start"
        onSubmit={(e) => {
          e.preventDefault();
          run(() => addPhone({ label, number }), () => setNumber(""));
        }}
      >
        <SelectField id="phone-label" label="Type" value={label} onChange={(e) => setLabel(e.target.value)}>
          {["Mobile", "Home", "Work", "Parent", "Other"].map((l) => (
            <option key={l}>{l}</option>
          ))}
        </SelectField>
        <Field id="phone-number" label="Mobile number" type="tel" inputMode="tel" prefix="+91" value={number} onChange={(e) => setNumber(e.target.value)} error={errors.number} data-testid="add-phone" />
        <button className="btn btn-secondary h-14" disabled={pending || !number.trim()} data-testid="add-phone-submit">
          <Plus size={17} aria-hidden /> Add
        </button>
      </form>
    </Card>
  );
}

/* ------------------------------------------------------------------------------------------ */

const BLANK = { label: "Home", fullName: "", phone: "", addressLine1: "", addressLine2: "", city: "", state: "", pincode: "" };

function AddressesSection({ addresses, userName, defaultPhone }: { addresses: Address[]; userName: string; defaultPhone: string }) {
  const [editing, setEditing] = useState<(typeof BLANK & { id?: number; makeDefault?: boolean }) | null>(null);
  const { pending, errors, setErrors, run } = useAction();
  const open = (a?: Address) => {
    setErrors({});
    setEditing(a ? { ...a } : { ...BLANK, fullName: userName.replace(/\s*\(.*\)$/, ""), phone: defaultPhone, makeDefault: addresses.length === 0 });
  };
  const set = (k: keyof typeof BLANK) => (e: { target: { value: string } }) => setEditing((s) => (s ? { ...s, [k]: e.target.value } : s));
  return (
    <Card
      id="addresses"
      title="Addresses"
      lead="Pick any of these at checkout. Your default is selected for you."
      icon={MapPin}
      action={
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => open()} data-testid="add-address">
          <Plus size={16} aria-hidden /> Add address
        </button>
      }
    >
      {addresses.length === 0 ? (
        <p className="text-[15px] text-ink-2">No saved addresses yet. Add one now, or tick &ldquo;Save this address&rdquo; at checkout.</p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {addresses.map((a) => (
            <li key={a.id} className={clsx("flex flex-col rounded-[20px] p-5", a.isDefault ? "bg-royal-tint/60 shadow-[inset_0_0_0_1.5px_var(--color-royal)]" : "bg-tile")} data-testid="address-card">
              <div className="flex items-center gap-2">
                <Home size={16} className="text-ink-2" aria-hidden />
                <span className="text-[15px] font-semibold">{a.label}</span>
                {a.isDefault && <DefaultBadge />}
              </div>
              <p className="mt-2 text-[14.5px] leading-[1.5] text-ink-2">
                <span className="text-ink">{a.fullName}</span>
                <br />
                {a.addressLine1}
                {a.addressLine2 && (
                  <>
                    <br />
                    {a.addressLine2}
                  </>
                )}
                <br />
                {a.city}, {a.state} {a.pincode}
                <br />
                <span data-tabular>{formatPhone(a.phone)}</span>
              </p>
              <div className="mt-auto flex items-center gap-1 pt-3">
                <button type="button" className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[14px] font-medium hover:bg-black/[0.05]" onClick={() => open(a)}>
                  <Pencil size={14} aria-hidden /> Edit
                </button>
                {!a.isDefault && (
                  <button type="button" className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[14px] font-medium hover:bg-black/[0.05]" onClick={() => run(() => setDefaultAddress(a.id))} disabled={pending}>
                    <Star size={14} aria-hidden /> Make default
                  </button>
                )}
                <span className="flex-1" />
                <IconAction label={`Delete ${a.label} address`} danger onClick={() => run(() => deleteAddress(a.id))} disabled={pending}>
                  <Trash2 size={17} />
                </IconAction>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Modal open={editing !== null} onClose={() => setEditing(null)} label={editing?.id ? "Edit address" : "Add an address"} className="max-w-[560px]" testId="address-modal">
        {editing && (
          <form
            className="p-6 sm:p-8"
            onSubmit={(e) => {
              e.preventDefault();
              run(() => saveAddress({ ...editing, id: editing.id ?? null }), () => setEditing(null));
            }}
          >
            <h3 className="t-title">{editing.id ? "Edit address" : "Add an address"}</h3>
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <SelectField id="addr-label" label="Label" value={editing.label} onChange={set("label")}>
                {["Home", "Hostel", "College", "Work", "Parents", "Other"].map((l) => (
                  <option key={l}>{l}</option>
                ))}
              </SelectField>
              <Field id="addr-name" label="Recipient's name" value={editing.fullName} onChange={set("fullName")} error={errors.fullName} autoComplete="name" />
              <Field id="addr-phone" label="Mobile number" type="tel" prefix="+91" value={editing.phone} onChange={set("phone")} error={errors.phone} autoComplete="tel-national" className="sm:col-span-2" />
              <Field id="addr-line1" label="Flat, house no., building, street" value={editing.addressLine1} onChange={set("addressLine1")} error={errors.addressLine1} autoComplete="address-line1" className="sm:col-span-2" data-testid="acc-addr-line1" />
              <Field id="addr-line2" label="Area, landmark (optional)" value={editing.addressLine2} onChange={set("addressLine2")} error={errors.addressLine2} autoComplete="address-line2" className="sm:col-span-2" />
              <Field id="addr-city" label="City" value={editing.city} onChange={set("city")} error={errors.city} autoComplete="address-level2" data-testid="acc-addr-city" />
              <Field id="addr-pin" label="PIN code" inputMode="numeric" maxLength={6} value={editing.pincode} onChange={set("pincode")} error={errors.pincode} autoComplete="postal-code" data-testid="acc-addr-pin" />
              <SelectField id="addr-state" label="State" value={editing.state} onChange={set("state")} error={errors.state} className="sm:col-span-2" data-testid="acc-addr-state">
                <option value="">Choose a state</option>
                {INDIAN_STATES.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </SelectField>
            </div>
            <label className="mt-4 flex items-center gap-2.5 text-[15px]">
              <input type="checkbox" className="h-4 w-4 accent-[var(--color-accent)]" checked={Boolean(editing.makeDefault)} onChange={(e) => setEditing((s) => (s ? { ...s, makeDefault: e.target.checked } : s))} />
              Use as my default address
            </label>
            <div className="mt-7 flex gap-2.5">
              <button className="btn btn-primary flex-1" disabled={pending} data-testid="acc-addr-save">
                {editing.id ? "Save changes" : "Save address"}
              </button>
              <button type="button" className="btn btn-ghost" onClick={() => setEditing(null)}>
                Cancel
              </button>
            </div>
          </form>
        )}
      </Modal>
    </Card>
  );
}

/* ------------------------------------------------------------------------------------------ */

const BRAND_STYLE: Record<string, string> = {
  Visa: "from-[#1a1f71] to-[#3a2fe6]",
  Mastercard: "from-[#2b2b2b] to-[#5b3a2e]",
  RuPay: "from-[#0b5d3b] to-[#0fa37a]",
  Amex: "from-[#1d4e89] to-[#2e86ab]",
  Card: "from-[#16144a] to-[#3a2fe6]",
};

function expired(m: Payment) {
  if (!m.expMonth || !m.expYear) return false;
  return new Date(m.expYear, m.expMonth, 1) <= new Date();
}

function PaymentsSection({ payments }: { payments: Payment[] }) {
  const [adding, setAdding] = useState<"none" | "card" | "upi">("none");
  const [card, setCard] = useState({ cardName: "", cardNumber: "", expiry: "" });
  const [upiId, setUpiId] = useState("");
  const { pending, errors, setErrors, run } = useAction();
  const reset = () => {
    setAdding("none");
    setCard({ cardName: "", cardNumber: "", expiry: "" });
    setUpiId("");
    setErrors({});
  };
  return (
    <Card id="payments" title="Payment methods" lead="Pay with one tap at checkout. We keep only the last four digits of a card, never the full number or CVC." icon={CreditCard}>
      {payments.length === 0 && <p className="text-[15px] text-ink-2">No saved payment methods yet.</p>}
      {payments.length > 0 && (
        <ul className="grid items-start gap-3 sm:grid-cols-2">
          {payments.map((m) =>
            m.type === "card" ? (
              <li key={m.id} className="flex flex-col gap-3" data-testid="saved-card">
                <div className={clsx("relative aspect-[1.7] overflow-hidden rounded-[20px] bg-gradient-to-br p-5 text-white shadow-[0_14px_30px_-14px_rgb(22_20_74/0.6)]", BRAND_STYLE[m.brand ?? "Card"] ?? BRAND_STYLE.Card)}>
                  <div className="absolute -right-10 -top-12 h-40 w-40 rounded-full bg-white/10" aria-hidden />
                  <div className="flex items-start justify-between">
                    <span className="text-[15px] font-semibold tracking-[0.02em]">{m.brand}</span>
                    {m.isDefault && <span className="rounded-full bg-white/20 px-2 py-0.5 text-[11px] font-semibold">Default</span>}
                  </div>
                  <p className="mt-6 font-mono text-[18px] tracking-[0.18em] sm:mt-8" data-tabular>
                    •••• •••• •••• {m.last4}
                  </p>
                  <div className="mt-3 flex items-end justify-between text-[12px] text-white/80">
                    <span className="truncate pr-3 uppercase tracking-[0.06em]">{m.holderName}</span>
                    <span data-tabular className={clsx(expired(m) && "rounded bg-danger px-1.5 text-white")}>
                      {expired(m) ? "Expired" : `${String(m.expMonth).padStart(2, "0")}/${String(m.expYear).slice(-2)}`}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  {!m.isDefault && (
                    <button type="button" className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[14px] font-medium hover:bg-black/[0.05]" onClick={() => run(() => setDefaultPayment(m.id))} disabled={pending}>
                      <Star size={14} aria-hidden /> Make default
                    </button>
                  )}
                  <span className="flex-1" />
                  <IconAction label={`Remove card ending ${m.last4}`} danger onClick={() => run(() => deletePaymentMethod(m.id))} disabled={pending}>
                    <Trash2 size={17} />
                  </IconAction>
                </div>
              </li>
            ) : (
              <li key={m.id} className="flex items-center gap-3 rounded-[20px] bg-tile p-4" data-testid="saved-upi">
                <span className="grid h-11 w-11 place-items-center rounded-[12px] bg-white text-[12px] font-bold text-royal-deep shadow-[inset_0_0_0_1px_var(--color-hair)]">UPI</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[15px] font-medium">{m.upiId}</p>
                  {m.isDefault ? (
                    <DefaultBadge />
                  ) : (
                    <button type="button" className="text-[13px] font-medium text-link hover:underline" onClick={() => run(() => setDefaultPayment(m.id))} disabled={pending}>
                      Make default
                    </button>
                  )}
                </div>
                <IconAction label={`Remove ${m.upiId}`} danger onClick={() => run(() => deletePaymentMethod(m.id))} disabled={pending}>
                  <Trash2 size={17} />
                </IconAction>
              </li>
            ),
          )}
        </ul>
      )}

      {adding === "none" && (
        <div className="mt-5 flex flex-wrap gap-2.5">
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setAdding("card")} data-testid="add-card">
            <Plus size={16} aria-hidden /> Add a card
          </button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setAdding("upi")} data-testid="add-upi">
            <Plus size={16} aria-hidden /> Add a UPI ID
          </button>
        </div>
      )}
      {adding === "card" && (
        <form
          className="mt-5 grid gap-3 rounded-[20px] bg-tile p-4 sm:grid-cols-2 sm:p-5"
          onSubmit={(e) => {
            e.preventDefault();
            run(() => addCard(card), reset);
          }}
        >
          <Field id="pm-name" label="Name on card" value={card.cardName} onChange={(e) => setCard({ ...card, cardName: e.target.value })} error={errors.cardName} autoComplete="cc-name" className="sm:col-span-2" data-testid="pm-name" />
          <Field id="pm-number" label="Card number" inputMode="numeric" value={card.cardNumber} onChange={(e) => setCard({ ...card, cardNumber: formatCardNumber(e.target.value) })} error={errors.cardNumber} autoComplete="cc-number" data-testid="pm-number" />
          <Field id="pm-exp" label="Expiry (MM/YY)" inputMode="numeric" value={card.expiry} onChange={(e) => setCard({ ...card, expiry: formatExpiry(e.target.value) })} error={errors.expiry} autoComplete="cc-exp" data-testid="pm-exp" />
          <p className="text-[13px] text-ink-2 sm:col-span-2">Test card: 4242 4242 4242 4242 with any future expiry. No CVC is needed to save a card.</p>
          <div className="flex gap-2 sm:col-span-2">
            <button className="btn btn-primary" disabled={pending} data-testid="pm-save">Save card</button>
            <button type="button" className="btn btn-ghost" onClick={reset}>Cancel</button>
          </div>
        </form>
      )}
      {adding === "upi" && (
        <form
          className="mt-5 flex flex-col gap-3 rounded-[20px] bg-tile p-4 sm:flex-row sm:items-start sm:p-5"
          onSubmit={(e) => {
            e.preventDefault();
            run(() => addUpi(upiId), reset);
          }}
        >
          <Field id="pm-upi" label="UPI ID (e.g. name@okbank)" value={upiId} onChange={(e) => setUpiId(e.target.value)} error={errors.upiId} className="flex-1" data-testid="pm-upi" />
          <div className="flex gap-2">
            <button className="btn btn-primary h-14" disabled={pending}>Save UPI ID</button>
            <button type="button" className="btn btn-ghost h-14" onClick={reset}>Cancel</button>
          </div>
        </form>
      )}
    </Card>
  );
}

function DeleteSection() {
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const { pending, errors, run } = useAction();
  return (
    <section id="delete" className="scroll-mt-24 rounded-[28px] bg-rose-tint/50 p-6 shadow-[inset_0_0_0_1px_rgb(215_0_50/0.15)] sm:p-8" aria-labelledby="delete-title">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-[34rem]">
          <h2 id="delete-title" className="text-[21px] font-semibold tracking-[-0.02em] text-rose-deep">
            Delete account
          </h2>
          <p className="mt-1 text-[14px] text-ink-2">Permanently deletes your account, orders, reviews, cart and saved details. This can&apos;t be undone.</p>
        </div>
        {!open && (
          <button type="button" className="btn btn-sm bg-white text-danger shadow-[inset_0_0_0_1px_rgb(215_0_50/0.25)] hover:bg-danger hover:text-white" onClick={() => setOpen(true)}>
            Delete my account
          </button>
        )}
      </div>
      {open && (
        <form
          className="mt-5 grid gap-3 sm:grid-cols-2"
          onSubmit={(e) => {
            e.preventDefault();
            run(() => deleteAccount({ password, confirm }));
          }}
        >
          <Field id="del-pw" label="Your password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} error={errors.password} autoComplete="current-password" />
          <Field id="del-confirm" label="Type DELETE to confirm" value={confirm} onChange={(e) => setConfirm(e.target.value)} error={errors.confirm} autoComplete="off" />
          <div className="flex gap-2 sm:col-span-2">
            <button className="btn bg-danger text-white hover:bg-danger/90" disabled={pending}>Delete permanently</button>
            <button type="button" className="btn btn-ghost" onClick={() => setOpen(false)}>Keep my account</button>
          </div>
        </form>
      )}
    </section>
  );
}
