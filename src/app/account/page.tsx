import { asc, desc, eq } from "drizzle-orm";
import type { Metadata } from "next";
import { AccountCenter } from "@/components/account-center";
import { db } from "@/db";
import { paymentMethods, userAddresses, userEmails, userPhones, users } from "@/db/schema";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Your account", robots: { index: false, follow: false } };

export default async function AccountPage() {
  const user = await requireUser("/account");
  const [[me], emails, phones, addresses, payments] = await Promise.all([
    db.select({ createdAt: users.createdAt }).from(users).where(eq(users.id, user.id)),
    db.select({ id: userEmails.id, email: userEmails.email }).from(userEmails).where(eq(userEmails.userId, user.id)).orderBy(asc(userEmails.id)),
    db.select().from(userPhones).where(eq(userPhones.userId, user.id)).orderBy(desc(userPhones.isDefault), asc(userPhones.id)),
    db.select().from(userAddresses).where(eq(userAddresses.userId, user.id)).orderBy(desc(userAddresses.isDefault), asc(userAddresses.id)),
    db.select().from(paymentMethods).where(eq(paymentMethods.userId, user.id)).orderBy(desc(paymentMethods.isDefault), asc(paymentMethods.id)),
  ]);
  return (
    <AccountCenter
      user={{ id: user.id, name: user.name, email: user.email, role: user.role, avatarVersion: user.avatarVersion, memberSince: me?.createdAt.toISOString() ?? null }}
      emails={emails}
      phones={phones.map((p) => ({ id: p.id, label: p.label, number: p.number, isDefault: p.isDefault }))}
      addresses={addresses.map((a) => ({
        id: a.id,
        label: a.label,
        fullName: a.fullName,
        phone: a.phone,
        addressLine1: a.addressLine1,
        addressLine2: a.addressLine2 ?? "",
        city: a.city,
        state: a.state,
        pincode: a.pincode,
        isDefault: a.isDefault,
      }))}
      payments={payments.map((m) => ({
        id: m.id,
        type: m.type as "card" | "upi",
        brand: m.brand,
        last4: m.last4,
        expMonth: m.expMonth,
        expYear: m.expYear,
        holderName: m.holderName,
        upiId: m.upiId,
        isDefault: m.isDefault,
      }))}
    />
  );
}
