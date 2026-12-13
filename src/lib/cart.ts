import "server-only";
import { and, asc, eq } from "drizzle-orm";
import { db, type Tx } from "@/db";
import { cartItems, carts, products } from "@/db/schema";
import { MAX_LINE_QTY } from "./pricing";
import type { CartState } from "./types";

export async function getCart(userId: string, tx: Tx | typeof db = db): Promise<CartState> {
  const [lines, [meta]] = await Promise.all([
    tx
      .select({
        productId: products.id,
        slug: products.slug,
        name: products.name,
        brand: products.brand,
        category: products.category,
        imageUrl: products.imageUrl,
        unitPrice: products.price,
        stock: products.stock,
        isActive: products.isActive,
        quantity: cartItems.quantity,
      })
      .from(cartItems)
      .innerJoin(products, eq(products.id, cartItems.productId))
      .where(eq(cartItems.userId, userId))
      .orderBy(asc(cartItems.addedAt), asc(products.name)),
    tx.select({ nameLabel: carts.nameLabel }).from(carts).where(eq(carts.userId, userId)),
  ]);
  return { lines, labelName: meta?.nameLabel ?? null };
}

/**
 * Adds `quantity` of a product, capped by stock and MAX_LINE_QTY.
 * Returns how many units were actually added (0 when out of stock).
 */
export async function addUnits(
  tx: Tx | typeof db,
  userId: string,
  productId: number,
  quantity: number,
): Promise<{ added: number; stock: number; name: string; reason?: "out" | "limit" | "inactive" }> {
  const [p] = await tx
    .select({ stock: products.stock, name: products.name, isActive: products.isActive })
    .from(products)
    .where(eq(products.id, productId));
  if (!p) return { added: 0, stock: 0, name: "Unknown item", reason: "inactive" };
  if (!p.isActive) return { added: 0, stock: p.stock, name: p.name, reason: "inactive" };
  const [existing] = await tx
    .select({ quantity: cartItems.quantity })
    .from(cartItems)
    .where(and(eq(cartItems.userId, userId), eq(cartItems.productId, productId)));
  const current = existing?.quantity ?? 0;
  const ceiling = Math.min(p.stock, MAX_LINE_QTY);
  const target = Math.min(current + quantity, ceiling);
  const added = Math.max(0, target - current);
  if (added === 0) return { added: 0, stock: p.stock, name: p.name, reason: p.stock <= current ? "out" : "limit" };
  await tx
    .insert(cartItems)
    .values({ userId, productId, quantity: target })
    .onConflictDoUpdate({ target: [cartItems.userId, cartItems.productId], set: { quantity: target } });
  return { added, stock: p.stock, name: p.name, reason: added < quantity ? "limit" : undefined };
}
