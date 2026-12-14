"use server";

import { after } from "next/server";
import { and, eq, gte, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { cartItems, carts, orderItems, orders, paymentMethods, products, userAddresses } from "@/db/schema";
import { assertUser, AuthError } from "@/lib/auth";
import { getCart } from "@/lib/cart";
import { addressSchema } from "@/lib/address";
import { sendOrderConfirmationEmail } from "@/lib/email";
import { digitsOnly, expiryValid, luhnValid, TEST_CARDS, UPI_RE } from "@/lib/payment";
import { normalizeLabel, priceCart, priceLine } from "@/lib/pricing";
import type { ActionResult } from "@/lib/types";


const paymentSchema = z.discriminatedUnion("method", [
  z.object({
    method: z.literal("card"),
    cardName: z.string().trim().min(2, "Enter the name on the card."),
    cardNumber: z.string().refine(luhnValid, "That card number isn't valid. Use the test card 4242 4242 4242 4242."),
    expiry: z.string().refine((v) => expiryValid(v), "Enter a future expiry date as MM/YY."),
    cvc: z.string().regex(/^\d{3,4}$/, "Enter the 3-digit CVC."),
  }),
  z.object({
    method: z.literal("upi"),
    upiId: z.string().trim().regex(UPI_RE, "Enter a UPI ID like name@okbank."),
  }),
  z.object({
    method: z.literal("saved"),
    id: z.number().int().positive(),
    cvc: z.string().optional(),
  }),
]);

export type PlaceOrderInput = {
  address: z.input<typeof addressSchema>;
  payment: z.input<typeof paymentSchema>;
  /** Save the delivery address / new card or UPI ID to the account after the order goes through. */
  saveAddress?: boolean;
  savePayment?: boolean;
};

class CheckoutError extends Error {}

export async function placeOrder(
  input: PlaceOrderInput,
): Promise<ActionResult<{ orderId: string; orderNumber: string }> & { fieldErrors?: Record<string, string> }> {
  try {
    const user = await assertUser();
    const address = addressSchema.safeParse(input.address);
    const payment = paymentSchema.safeParse(input.payment);
    if (!address.success || !payment.success) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of [...(address.error?.issues ?? []), ...(payment.error?.issues ?? [])]) {
        fieldErrors[String(issue.path[issue.path.length - 1])] ??= issue.message;
      }
      return { ok: false, error: "Check the highlighted fields.", fieldErrors };
    }

    // Simulated gateway: no real money moves. Specific test values decline so the error path is demonstrable.
    await new Promise((r) => setTimeout(r, 700));
    const pay = payment.data;
    if (pay.method === "card" && digitsOnly(pay.cardNumber) === digitsOnly(TEST_CARDS.decline)) {
      return { ok: false, error: "Test payment declined (card 4000 0000 0000 0002 always declines). Use 4242 4242 4242 4242." };
    }
    if (pay.method === "upi" && pay.upiId.toLowerCase().startsWith("fail@")) {
      return { ok: false, error: "Test UPI payment declined (fail@… always declines). Try any other UPI ID." };
    }
    let paymentMethod: string;
    if (pay.method === "saved") {
      const [m] = await db.select().from(paymentMethods).where(and(eq(paymentMethods.id, pay.id), eq(paymentMethods.userId, user.id)));
      if (!m) return { ok: false, error: "That saved payment method isn't on your account any more. Choose another." };
      if (m.type === "card") {
        if (m.expMonth && m.expYear && new Date(m.expYear, m.expMonth, 1) <= new Date()) {
          return { ok: false, error: "That saved card has expired. Choose another or add a new card.", fieldErrors: { savedCvc: "This card has expired." } };
        }
        if (!/^\d{3,4}$/.test(pay.cvc ?? "")) return { ok: false, error: "Check the highlighted fields.", fieldErrors: { savedCvc: "Enter the card's 3-digit CVC." } };
        paymentMethod = `Test card •••• ${m.last4}`;
      } else {
        if ((m.upiId ?? "").startsWith("fail@")) return { ok: false, error: "Test UPI payment declined (fail@… always declines). Try any other UPI ID." };
        paymentMethod = `Test UPI · ${m.upiId}`;
      }
    } else {
      paymentMethod = pay.method === "card" ? `Test card •••• ${digitsOnly(pay.cardNumber).slice(-4)}` : `Test UPI · ${pay.upiId}`;
    }

    const result = await db.transaction(async (tx) => {
      const cart = await getCart(user.id, tx);
      if (!cart.lines.length) throw new CheckoutError("Your cart is empty.");
      const lines = [...cart.lines].sort((a, b) => a.productId - b.productId); // consistent lock order

      // Atomic, race-safe stock decrement: only succeeds if enough stock remains.
      const charged: { productId: number; unitPrice: number; quantity: number; name: string; brand: string; imageUrl: string }[] = [];
      const short: string[] = [];
      for (const l of lines) {
        const [row] = await tx
          .update(products)
          .set({ stock: sql`${products.stock} - ${l.quantity}`, updatedAt: new Date() })
          .where(and(eq(products.id, l.productId), eq(products.isActive, true), gte(products.stock, l.quantity)))
          .returning({ price: products.price, name: products.name, brand: products.brand, imageUrl: products.imageUrl });
        if (!row) short.push(l.name);
        else charged.push({ productId: l.productId, unitPrice: row.price, quantity: l.quantity, name: row.name, brand: row.brand, imageUrl: row.imageUrl });
      }
      if (short.length) {
        throw new CheckoutError(`Not enough stock left for: ${short.join(", ")}. Update your cart and try again.`);
      }

      const labelName = normalizeLabel(cart.labelName);
      const totals = priceCart(charged, { labelName });
      const now = new Date();
      const orderNumber = `IW-${now.toISOString().slice(2, 10).replace(/-/g, "")}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
      const a = address.data;
      const [order] = await tx
        .insert(orders)
        .values({
          orderNumber,
          userId: user.id,
          status: "placed",
          itemsSubtotal: totals.itemsSubtotal,
          bulkDiscount: totals.bulkDiscount,
          labelName,
          labelFee: totals.labelFee,
          shippingFee: totals.shippingFee,
          total: totals.total,
          fullName: a.fullName,
          phone: a.phone,
          addressLine1: a.addressLine1,
          addressLine2: a.addressLine2 || null,
          city: a.city,
          state: a.state,
          pincode: a.pincode,
          paymentMethod,
          paymentRef: `SIM-${crypto.randomUUID().slice(0, 13).toUpperCase()}`,
        })
        .returning({ id: orders.id, orderNumber: orders.orderNumber });
      await tx.insert(orderItems).values(
        charged.map((c) => {
          const p = priceLine(c.unitPrice, c.quantity);
          return { orderId: order.id, productId: c.productId, name: c.name, brand: c.brand, imageUrl: c.imageUrl, unitPrice: c.unitPrice, quantity: c.quantity, discount: p.discount, lineTotal: p.total };
        }),
      );
      await tx.delete(cartItems).where(eq(cartItems.userId, user.id));
      await tx.update(carts).set({ nameLabel: null, updatedAt: now }).where(eq(carts.userId, user.id));
      return order;
    });

    revalidatePath("/", "layout");
    after(() => sendOrderConfirmationEmail(result.id));
    if (input.saveAddress) await saveAddressFromCheckout(user.id, address.data);
    if (input.savePayment && pay.method !== "saved") await savePaymentFromCheckout(user.id, pay);
    return { ok: true, data: { orderId: result.id, orderNumber: result.orderNumber } };
  } catch (err) {
    if (err instanceof CheckoutError) return { ok: false, error: err.message };
    if (err instanceof AuthError) return { ok: false, error: err.message, needsLogin: true };
    console.error("[placeOrder]", err);
    return { ok: false, error: "We couldn't place your order. Nothing was charged — try again." };
  }
}

/** "Save this address" at checkout: adds it to the address book unless it's already there. */
async function saveAddressFromCheckout(userId: string, a: z.output<typeof addressSchema>) {
  try {
    const existing = await db.select().from(userAddresses).where(eq(userAddresses.userId, userId));
    const same = existing.some((e) => e.addressLine1.toLowerCase() === a.addressLine1.toLowerCase() && e.pincode === a.pincode && e.fullName.toLowerCase() === a.fullName.toLowerCase());
    if (same || existing.length >= 10) return;
    await db.insert(userAddresses).values({ ...a, addressLine2: a.addressLine2 || null, userId, label: existing.length ? "Other" : "Home", isDefault: existing.length === 0 });
  } catch (err) {
    console.error("[placeOrder] save address", err);
  }
}

/** "Save for next time": keeps only brand, last four, expiry and name for a card. */
async function savePaymentFromCheckout(userId: string, pay: Exclude<z.output<typeof paymentSchema>, { method: "saved" }>) {
  try {
    const existing = await db.select().from(paymentMethods).where(eq(paymentMethods.userId, userId));
    if (existing.length >= 10) return;
    if (pay.method === "card") {
      const digits = digitsOnly(pay.cardNumber);
      const [mm, yy] = pay.expiry.split("/").map((v) => Number(v.trim()));
      if (existing.some((e) => e.type === "card" && e.last4 === digits.slice(-4) && e.expMonth === mm && e.expYear === 2000 + yy)) return;
      const brand = /^4/.test(digits) ? "Visa" : /^(5[1-5]|2[2-7])/.test(digits) ? "Mastercard" : /^3[47]/.test(digits) ? "Amex" : /^(60|65|81|82|508)/.test(digits) ? "RuPay" : "Card";
      await db.insert(paymentMethods).values({ userId, type: "card", brand, last4: digits.slice(-4), expMonth: mm, expYear: 2000 + yy, holderName: pay.cardName, isDefault: existing.length === 0 });
    } else {
      const upi = pay.upiId.toLowerCase();
      if (existing.some((e) => e.upiId === upi)) return;
      await db.insert(paymentMethods).values({ userId, type: "upi", upiId: upi, isDefault: existing.length === 0 });
    }
  } catch (err) {
    console.error("[placeOrder] save payment", err);
  }
}
