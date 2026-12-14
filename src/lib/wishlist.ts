import "server-only";
import { and, desc, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { stockAlerts, wishlistItems } from "@/db/schema";

export async function getWishlistIds(userId: string): Promise<number[]> {
  const rows = await db.select({ id: wishlistItems.productId }).from(wishlistItems).where(eq(wishlistItems.userId, userId)).orderBy(desc(wishlistItems.createdAt));
  return rows.map((r) => r.id);
}

export async function getStockAlertIds(userId: string): Promise<number[]> {
  const rows = await db.select({ id: stockAlerts.productId }).from(stockAlerts).where(and(eq(stockAlerts.userId, userId), isNull(stockAlerts.notifiedAt)));
  return rows.map((r) => r.id);
}
