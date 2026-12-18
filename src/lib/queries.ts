import "server-only";
import { and, asc, desc, eq, gt, ilike, inArray, or, sql, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { classListItems, classLists, products, type Category } from "@/db/schema";
import type { SortValue } from "./catalog";
import type { ProductCardData } from "./types";

export const cardColumns = {
  id: products.id,
  slug: products.slug,
  name: products.name,
  brand: products.brand,
  category: products.category,
  price: products.price,
  stock: products.stock,
  imageUrl: products.imageUrl,
  ratingAvg: products.ratingAvg,
  reviewCount: products.reviewCount,
};

export type CatalogFilters = {
  q?: string;
  category?: Category | null;
  brands?: string[];
  sort?: SortValue;
  inStock?: boolean;
};

export async function searchProducts(filters: CatalogFilters): Promise<ProductCardData[]> {
  // Postgres rejects NUL bytes in text, so strip them from anything typed into the URL.
  const noNul = (v: string) => v.replace(/\u0000/g, "");
  const f: CatalogFilters = { ...filters, q: filters.q && noNul(filters.q), brands: filters.brands?.map(noNul).filter(Boolean) };
  const where: SQL[] = [eq(products.isActive, true)];
  const q = f.q?.trim();
  if (q) {
    const terms = q.split(/\s+/).filter(Boolean).slice(0, 6);
    for (const term of terms) {
      const like = `%${term.replace(/[%_\\]/g, (m) => `\\${m}`)}%`;
      where.push(
        or(
          ilike(products.name, like),
          ilike(products.brand, like),
          ilike(products.description, like),
          sql`array_to_string(${products.tags}, ' ') ilike ${like}`,
        )!,
      );
    }
  }
  if (f.category) where.push(eq(products.category, f.category));
  if (f.brands?.length) where.push(inArray(products.brand, f.brands));
  if (f.inStock) where.push(gt(products.stock, 0));

  const order = (() => {
    switch (f.sort) {
      case "price-asc":
        return [asc(products.price), asc(products.name)];
      case "price-desc":
        return [desc(products.price), asc(products.name)];
      case "rating":
        return [desc(sql`(${products.ratingAvg} * ${products.reviewCount} + 3.8 * 3) / (${products.reviewCount} + 3)`), asc(products.name)];
      case "newest":
        return [desc(products.createdAt), asc(products.name)];
      default:
        // Featured: in-stock first, then social proof, then freshness
        return [desc(sql`${products.stock} > 0`), desc(products.reviewCount), desc(products.ratingAvg), desc(products.createdAt)];
    }
  })();

  return db.select(cardColumns).from(products).where(and(...where)).orderBy(...order).limit(120);
}

export async function getBrands(category?: Category | null) {
  const rows = await db
    .selectDistinct({ brand: products.brand })
    .from(products)
    .where(category ? and(eq(products.isActive, true), eq(products.category, category)) : eq(products.isActive, true))
    .orderBy(asc(products.brand));
  return rows.map((r) => r.brand);
}

export async function getClassListsWithItems(opts: { includeInactive?: boolean } = {}) {
  const lists = await db
    .select()
    .from(classLists)
    .where(opts.includeInactive ? undefined : eq(classLists.isActive, true))
    .orderBy(asc(classLists.id));
  if (!lists.length) return [];
  const items = await db
    .select({
      classListId: classListItems.classListId,
      quantity: classListItems.quantity,
      position: classListItems.position,
      product: cardColumns,
      isActive: products.isActive,
    })
    .from(classListItems)
    .innerJoin(products, eq(products.id, classListItems.productId))
    .where(inArray(classListItems.classListId, lists.map((l) => l.id)))
    .orderBy(asc(classListItems.position));
  return lists.map((l) => {
    const its = items.filter((i) => i.classListId === l.id);
    return {
      ...l,
      items: its.map((i) => ({ quantity: i.quantity, product: i.product, isActive: i.isActive })),
    };
  });
}

export type ClassListWithItems = Awaited<ReturnType<typeof getClassListsWithItems>>[number];
