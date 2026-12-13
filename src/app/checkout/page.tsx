import { desc, eq } from "drizzle-orm";
import type { Metadata } from "next";
import { CheckoutForm } from "@/components/checkout-form";
import { db } from "@/db";
import { orders } from "@/db/schema";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Checkout" };

export default async function CheckoutPage() {
  const user = await requireUser("/checkout");
  const [last] = await db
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
    .limit(1);
  return (
    <CheckoutForm
      defaults={{
        fullName: last?.fullName ?? user.name,
        phone: last?.phone ?? "",
        addressLine1: last?.addressLine1 ?? "",
        addressLine2: last?.addressLine2 ?? "",
        city: last?.city ?? "",
        state: last?.state ?? "",
        pincode: last?.pincode ?? "",
      }}
      hasSaved={Boolean(last)}
    />
  );
}
