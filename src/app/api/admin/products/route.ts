import { asc } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { products } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";

/** Admin-only inventory feed. Guarded by proxy.ts AND re-checked here against the database. */
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Log in to continue." }, { status: 401 });
  if (user.role !== "admin") return NextResponse.json({ error: "Admins only." }, { status: 403 });
  const rows = await db
    .select({ id: products.id, slug: products.slug, name: products.name, brand: products.brand, stock: products.stock, price: products.price, isActive: products.isActive })
    .from(products)
    .orderBy(asc(products.id));
  return NextResponse.json({ products: rows });
}
