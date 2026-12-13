import "server-only";
import { and, desc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { orderItems, orders, products } from "@/db/schema";

/** Returns the order only if it belongs to `userId` (or any order when `asAdmin`). */
export async function getOrderForViewer(orderId: string, viewer: { id: string; role: "user" | "admin" }, asAdmin = false) {
  if (!/^[0-9a-f-]{36}$/i.test(orderId)) return null;
  const where = asAdmin && viewer.role === "admin" ? eq(orders.id, orderId) : and(eq(orders.id, orderId), eq(orders.userId, viewer.id));
  const [order] = await db.select().from(orders).where(where).limit(1);
  if (!order) return null;
  const items = await db
    .select({
      id: orderItems.id,
      productId: orderItems.productId,
      name: orderItems.name,
      brand: orderItems.brand,
      imageUrl: orderItems.imageUrl,
      unitPrice: orderItems.unitPrice,
      quantity: orderItems.quantity,
      discount: orderItems.discount,
      lineTotal: orderItems.lineTotal,
      slug: products.slug,
      stock: products.stock,
    })
    .from(orderItems)
    .leftJoin(products, eq(products.id, orderItems.productId))
    .where(eq(orderItems.orderId, order.id))
    .orderBy(orderItems.id);
  return { ...order, items };
}

export async function listOrdersForUser(userId: string) {
  const rows = await db.select().from(orders).where(eq(orders.userId, userId)).orderBy(desc(orders.createdAt));
  if (!rows.length) return [];
  const items = await db
    .select({
      orderId: orderItems.orderId,
      name: orderItems.name,
      brand: orderItems.brand,
      imageUrl: orderItems.imageUrl,
      unitPrice: orderItems.unitPrice,
      quantity: orderItems.quantity,
      discount: orderItems.discount,
      lineTotal: orderItems.lineTotal,
      stock: products.stock,
      slug: products.slug,
    })
    .from(orderItems)
    .leftJoin(products, eq(products.id, orderItems.productId))
    .where(inArray(orderItems.orderId, rows.map((r) => r.id)))
    .orderBy(orderItems.id);
  return rows.map((o) => ({ ...o, items: items.filter((i) => i.orderId === o.id) }));
}
