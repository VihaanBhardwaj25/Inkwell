import { asc, desc, eq } from "drizzle-orm";
import type { Metadata } from "next";
import { CheckoutForm } from "@/components/checkout-form";
import { db } from "@/db";
import { orders, paymentMethods, userAddresses, userPhones } from "@/db/schema";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Checkout" };

export default async function CheckoutPage() {
  const user = await requireUser("/checkout");
  const [[last], addresses, payments, [phone]] = await Promise.all([
    db
      .select({
        fullName: orders.fullName,
        phone: orders.phone,
        addressLine1: orders.addressLine1,
        addressLine2: orders.addressLine2,
        city: orders.city,
        state: orders.state,
        pincode: orders.pincode,
      })
      .from(orders)
      .where(eq(orders.userId, user.id))
      .orderBy(desc(orders.createdAt))
      .limit(1),
    db.select().from(userAddresses).where(eq(userAddresses.userId, user.id)).orderBy(desc(userAddresses.isDefault), asc(userAddresses.id)),
    db.select().from(paymentMethods).where(eq(paymentMethods.userId, user.id)).orderBy(desc(paymentMethods.isDefault), asc(paymentMethods.id)),
    db.select({ number: userPhones.number }).from(userPhones).where(eq(userPhones.userId, user.id)).orderBy(desc(userPhones.isDefault)).limit(1),
  ]);
  const saved = addresses.map((a) => ({
    id: a.id,
    label: a.label,
    isDefault: a.isDefault,
    fullName: a.fullName,
    phone: a.phone,
    addressLine1: a.addressLine1,
    addressLine2: a.addressLine2 ?? "",
    city: a.city,
    state: a.state,
    pincode: a.pincode,
  }));
  const first = saved[0];
  const fallback = {
    fullName: last?.fullName ?? user.name.replace(/\s*\(.*\)$/, ""),
    phone: last?.phone ?? phone?.number ?? "",
    addressLine1: last?.addressLine1 ?? "",
    addressLine2: last?.addressLine2 ?? "",
    city: last?.city ?? "",
    state: last?.state ?? "",
    pincode: last?.pincode ?? "",
  };
  const now = new Date();
  return (
    <CheckoutForm
      defaults={first ? { fullName: first.fullName, phone: first.phone, addressLine1: first.addressLine1, addressLine2: first.addressLine2, city: first.city, state: first.state, pincode: first.pincode } : fallback}
      hasSaved={!first && Boolean(last)}
      savedAddresses={saved}
      savedPayments={payments.map((m) => ({
        id: m.id,
        type: m.type as "card" | "upi",
        label: m.type === "card" ? `${m.brand} •••• ${m.last4}` : (m.upiId ?? "UPI"),
        detail: m.type === "card" ? `Expires ${String(m.expMonth).padStart(2, "0")}/${String(m.expYear).slice(-2)}` : "UPI",
        expired: m.type === "card" && Boolean(m.expMonth && m.expYear && new Date(m.expYear, m.expMonth!, 1) <= now),
        isDefault: m.isDefault,
      }))}
    />
  );
}
