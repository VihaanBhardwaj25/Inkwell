"use server";

import { and, count, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { products, stockAlerts, wishlistItems } from "@/db/schema";
import { assertUser, AuthError } from "@/lib/auth";
import type { ActionResult } from "@/lib/types";

const MAX_ITEMS = 200;

/** Adds or removes a product from the signed-in shopper's wishlist; returns the new state. */
export async function toggleWishlist(productId: number): Promise<ActionResult<{ saved: boolean }>> {
  try {
    const user = await assertUser();
    if (!Number.isInteger(productId) || productId <= 0) return { ok: false, error: "That product doesn't exist." };
    const removed = await db
      .delete(wishlistItems)
      .where(and(eq(wishlistItems.userId, user.id), eq(wishlistItems.productId, productId)))
      .returning({ productId: wishlistItems.productId });
    if (removed.length) {
      revalidatePath("/wishlist");
      return { ok: true, message: "Removed from your wishlist", data: { saved: false } };
    }
    const [product] = await db.select({ id: products.id }).from(products).where(and(eq(products.id, productId), eq(products.isActive, true)));
    if (!product) return { ok: false, error: "That product isn't available any more." };
    const [{ n }] = await db.select({ n: count() }).from(wishlistItems).where(eq(wishlistItems.userId, user.id));
    if (n >= MAX_ITEMS) return { ok: false, error: `Your wishlist is full (${MAX_ITEMS} items). Remove something first.` };
    await db.insert(wishlistItems).values({ userId: user.id, productId }).onConflictDoNothing();
    revalidatePath("/wishlist");
    return { ok: true, message: "Saved to your wishlist", data: { saved: true } };
  } catch (err) {
    if (err instanceof AuthError) return { ok: false, error: err.message, needsLogin: err.status === 401 };
    console.error("[wishlist]", err);
    return { ok: false, error: "Couldn't update your wishlist. Try again." };
  }
}

/** "Notify me when it's back": turns the alert on or off for an out-of-stock product. */
export async function toggleStockAlert(productId: number): Promise<ActionResult<{ on: boolean }>> {
  try {
    const user = await assertUser();
    const [product] = await db.select({ id: products.id, stock: products.stock }).from(products).where(and(eq(products.id, productId), eq(products.isActive, true)));
    if (!product) return { ok: false, error: "That product isn't available any more." };
    const [existing] = await db
      .select({ notifiedAt: stockAlerts.notifiedAt })
      .from(stockAlerts)
      .where(and(eq(stockAlerts.userId, user.id), eq(stockAlerts.productId, productId)));
    if (existing && !existing.notifiedAt) {
      await db.delete(stockAlerts).where(and(eq(stockAlerts.userId, user.id), eq(stockAlerts.productId, productId)));
      return { ok: true, message: "We won't email you about this one.", data: { on: false } };
    }
    if (product.stock > 0) return { ok: false, error: "Good news: it's in stock right now." };
    await db
      .insert(stockAlerts)
      .values({ userId: user.id, productId })
      .onConflictDoUpdate({ target: [stockAlerts.userId, stockAlerts.productId], set: { notifiedAt: null, createdAt: new Date() } });
    return { ok: true, message: `We'll email ${user.email} when it's back.`, data: { on: true } };
  } catch (err) {
    if (err instanceof AuthError) return { ok: false, error: err.message, needsLogin: err.status === 401 };
    console.error("[stock-alert]", err);
    return { ok: false, error: "Couldn't set that up. Try again." };
  }
}
