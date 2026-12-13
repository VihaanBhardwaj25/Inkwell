"use server";

import { and, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { cartItems, carts, classListItems, classLists, orderItems, orders, products } from "@/db/schema";
import { assertUser, AuthError } from "@/lib/auth";
import { addUnits, getCart } from "@/lib/cart";
import { MAX_LINE_QTY, normalizeLabel } from "@/lib/pricing";
import type { ActionResult, CartState } from "@/lib/types";

type CartResult<T = object> = ActionResult<{ cart: CartState } & T>;

function fail(err: unknown): { ok: false; error: string; needsLogin?: boolean } {
  if (err instanceof AuthError) return { ok: false, error: err.message, needsLogin: err.status === 401 };
  console.error("[cart]", err);
  return { ok: false, error: "Something went wrong updating your cart. Try again." };
}

export async function fetchCart(): Promise<CartResult> {
  try {
    const user = await assertUser();
    return { ok: true, data: { cart: await getCart(user.id) } };
  } catch (err) {
    return fail(err);
  }
}

const idSchema = z.number().int().positive();
const qtySchema = z.number().int().min(1).max(MAX_LINE_QTY);

export async function addToCart(productId: number, quantity = 1): Promise<CartResult<{ added: number }>> {
  try {
    const user = await assertUser();
    const pid = idSchema.parse(productId);
    const qty = qtySchema.parse(quantity);
    const res = await addUnits(db, user.id, pid, qty);
    const cart = await getCart(user.id);
    if (res.added === 0) {
      const error =
        res.reason === "inactive"
          ? `${res.name} is no longer available.`
          : res.stock === 0
            ? `${res.name} is out of stock.`
            : `You already have all ${Math.min(res.stock, MAX_LINE_QTY)} available in your cart.`;
      return { ok: false, error };
    }
    const message =
      res.added < qty ? `Added ${res.added} — that's all we have in stock.` : `Added ${res.added} × ${res.name}`;
    return { ok: true, message, data: { cart, added: res.added } };
  } catch (err) {
    return fail(err);
  }
}

export async function setCartQuantity(productId: number, quantity: number): Promise<CartResult> {
  try {
    const user = await assertUser();
    const pid = idSchema.parse(productId);
    const qty = z.number().int().min(0).max(MAX_LINE_QTY).parse(quantity);
    let message: string | undefined;
    if (qty === 0) {
      await db.delete(cartItems).where(and(eq(cartItems.userId, user.id), eq(cartItems.productId, pid)));
    } else {
      const [p] = await db.select({ stock: products.stock }).from(products).where(eq(products.id, pid));
      const capped = Math.min(qty, p?.stock ?? 0);
      if (capped <= 0) {
        await db.delete(cartItems).where(and(eq(cartItems.userId, user.id), eq(cartItems.productId, pid)));
        message = "That item just went out of stock, so we removed it.";
      } else {
        if (capped < qty) message = `Only ${capped} in stock — quantity adjusted.`;
        await db
          .update(cartItems)
          .set({ quantity: capped })
          .where(and(eq(cartItems.userId, user.id), eq(cartItems.productId, pid)));
      }
    }
    return { ok: true, message, data: { cart: await getCart(user.id) } };
  } catch (err) {
    return fail(err);
  }
}

export async function removeFromCart(productId: number): Promise<CartResult> {
  return setCartQuantity(productId, 0);
}

export async function setNameLabel(label: string | null): Promise<CartResult> {
  try {
    const user = await assertUser();
    const clean = normalizeLabel(label);
    await db
      .insert(carts)
      .values({ userId: user.id, nameLabel: clean, updatedAt: new Date() })
      .onConflictDoUpdate({ target: carts.userId, set: { nameLabel: clean, updatedAt: new Date() } });
    return { ok: true, message: clean ? `Name labels added for “${clean}”` : "Name labels removed", data: { cart: await getCart(user.id) } };
  } catch (err) {
    return fail(err);
  }
}

export type BulkAddReport = { added: { name: string; quantity: number }[]; skipped: { name: string; reason: string }[] };

async function addMany(userId: string, wanted: { productId: number; quantity: number; name: string }[], mode: "partial" | "whole") {
  const report: BulkAddReport = { added: [], skipped: [] };
  await db.transaction(async (tx) => {
    for (const w of wanted) {
      const [p] = await tx
        .select({ stock: products.stock, isActive: products.isActive, name: products.name })
        .from(products)
        .where(eq(products.id, w.productId));
      if (!p || !p.isActive) {
        report.skipped.push({ name: w.name, reason: "no longer sold" });
        continue;
      }
      const [existing] = await tx
        .select({ quantity: cartItems.quantity })
        .from(cartItems)
        .where(and(eq(cartItems.userId, userId), eq(cartItems.productId, w.productId)));
      const inCart = existing?.quantity ?? 0;
      const available = Math.min(p.stock, MAX_LINE_QTY) - inCart;
      if (p.stock === 0) {
        report.skipped.push({ name: p.name, reason: "out of stock" });
        continue;
      }
      if (available < w.quantity && mode === "whole") {
        report.skipped.push({ name: p.name, reason: available <= 0 ? "already at stock limit in your cart" : `only ${p.stock} left` });
        continue;
      }
      const res = await addUnits(tx, userId, w.productId, w.quantity);
      if (res.added > 0) report.added.push({ name: p.name, quantity: res.added });
      else report.skipped.push({ name: p.name, reason: "already at stock limit in your cart" });
    }
  });
  return report;
}

export async function addClassListToCart(classListId: number): Promise<CartResult<{ report: BulkAddReport; listName: string }>> {
  try {
    const user = await assertUser();
    const [list] = await db.select().from(classLists).where(and(eq(classLists.id, idSchema.parse(classListId)), eq(classLists.isActive, true)));
    if (!list) return { ok: false, error: "That class list isn't available any more." };
    const items = await db
      .select({ productId: classListItems.productId, quantity: classListItems.quantity, name: products.name })
      .from(classListItems)
      .innerJoin(products, eq(products.id, classListItems.productId))
      .where(eq(classListItems.classListId, list.id))
      .orderBy(classListItems.position);
    const report = await addMany(user.id, items, "partial");
    return { ok: true, data: { cart: await getCart(user.id), report, listName: list.name } };
  } catch (err) {
    return fail(err);
  }
}

const kitSchema = z.array(z.object({ productId: idSchema, quantity: qtySchema })).min(1).max(12);

export async function addKitToCart(items: { productId: number; quantity: number }[]): Promise<CartResult<{ report: BulkAddReport }>> {
  try {
    const user = await assertUser();
    const parsed = kitSchema.parse(items);
    const names = await db
      .select({ id: products.id, name: products.name })
      .from(products)
      .where(inArray(products.id, parsed.map((p) => p.productId)));
    const nameOf = new Map(names.map((n) => [n.id, n.name]));
    const report = await addMany(
      user.id,
      parsed.map((p) => ({ ...p, name: nameOf.get(p.productId) ?? "Item" })),
      "partial",
    );
    return { ok: true, data: { cart: await getCart(user.id), report } };
  } catch (err) {
    return fail(err);
  }
}

export async function buyAgain(orderId: string): Promise<CartResult<{ report: BulkAddReport }>> {
  try {
    const user = await assertUser();
    const id = z.string().uuid().parse(orderId);
    const [order] = await db.select({ id: orders.id }).from(orders).where(and(eq(orders.id, id), eq(orders.userId, user.id)));
    if (!order) return { ok: false, error: "We couldn't find that order." };
    const items = await db
      .select({ productId: orderItems.productId, quantity: orderItems.quantity, name: orderItems.name })
      .from(orderItems)
      .where(eq(orderItems.orderId, order.id));
    const report: BulkAddReport = { added: [], skipped: [] };
    const sellable = items.filter((i): i is typeof i & { productId: number } => {
      if (i.productId == null) report.skipped.push({ name: i.name, reason: "no longer sold" });
      return i.productId != null;
    });
    const res = await addMany(user.id, sellable, "whole");
    report.added.push(...res.added);
    report.skipped.push(...res.skipped);
    return { ok: true, data: { cart: await getCart(user.id), report } };
  } catch (err) {
    return fail(err);
  }
}
