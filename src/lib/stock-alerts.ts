import "server-only";
import { and, eq, gt, inArray, isNull } from "drizzle-orm";
import { db } from "@/db";
import { products, stockAlerts, users } from "@/db/schema";
import { sendBackInStockEmail } from "./email";

/**
 * Emails everyone waiting on these products if they are now in stock. Each alert is claimed
 * (notifiedAt set) in the same statement that selects it, so concurrent restocks never send twice.
 * Safe to call after any stock change.
 */
export async function notifyBackInStock(productIds: number[]) {
  if (!productIds.length) return 0;
  const live = await db
    .select({ id: products.id, slug: products.slug, name: products.name, brand: products.brand, price: products.price, imageUrl: products.imageUrl, stock: products.stock })
    .from(products)
    .where(and(inArray(products.id, productIds), eq(products.isActive, true), gt(products.stock, 0)));
  let sent = 0;
  for (const product of live) {
    const claimed = await db
      .update(stockAlerts)
      .set({ notifiedAt: new Date() })
      .where(and(eq(stockAlerts.productId, product.id), isNull(stockAlerts.notifiedAt)))
      .returning({ userId: stockAlerts.userId, createdAt: stockAlerts.createdAt });
    if (!claimed.length) continue;
    const people = await db.select({ id: users.id, name: users.name, email: users.email }).from(users).where(inArray(users.id, claimed.map((c) => c.userId)));
    for (const person of people) {
      const alert = claimed.find((c) => c.userId === person.id)!;
      await sendBackInStockEmail(person, product, `${person.id}/${product.id}/${alert.createdAt.getTime()}`);
      sent++;
    }
    console.info(`[stock-alerts] ${product.slug}: notified ${people.length}`);
  }
  return sent;
}
