"use server";

import { and, eq, gte, ne, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { categoryEnum, classListItems, classLists, orders, orderStatusEnum, products, reviews } from "@/db/schema";
import { assertAdmin, AuthError } from "@/lib/auth";
import { probeAI } from "@/lib/ai";
import { refreshProductReviews, SUMMARY_MIN_REVIEWS } from "@/lib/review-summary";
import { notifyBackInStock } from "@/lib/stock-alerts";
import type { ActionResult } from "@/lib/types";

export type AdminFormState =
  | { ok?: boolean; message?: string; error?: string; fieldErrors?: Record<string, string>; id?: number }
  | undefined;

function slugify(s: string) {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/[\s_-]+/g, "-")
    .slice(0, 80);
}

async function uniqueSlug(table: typeof products | typeof classLists, base: string, excludeId?: number) {
  let slug = base || "item";
  for (let i = 2; i < 50; i++) {
    const rows = await db
      .select({ id: table.id })
      .from(table)
      .where(excludeId ? and(eq(table.slug, slug), ne(table.id, excludeId)) : eq(table.slug, slug));
    if (!rows.length) return slug;
    slug = `${base}-${i}`;
  }
  return `${base}-${Date.now()}`;
}

function issuesToFields(issues: z.core.$ZodIssue[]) {
  const out: Record<string, string> = {};
  for (const i of issues) out[String(i.path[0])] ??= i.message;
  return out;
}

function authFail(err: unknown): { error: string } {
  if (err instanceof AuthError) return { error: err.message };
  console.error("[admin]", err);
  return { error: "Something went wrong. Nothing was saved." };
}

const imageUrl = z
  .string()
  .trim()
  .min(1, "Add an image URL or choose a studio illustration.")
  .refine((v) => v.startsWith("/") || /^https:\/\/\S+$/i.test(v), "Use an https:// URL or a /products/… path.");

const productSchema = z.object({
  name: z.string().trim().min(3, "Enter a product name.").max(120),
  brand: z.string().trim().min(2, "Enter the brand.").max(40),
  category: z.enum(categoryEnum.enumValues, { message: "Choose a category." }),
  price: z.coerce.number({ message: "Enter a price." }).positive("Price must be above ₹0.").max(100000, "That price looks too high."),
  stock: z.coerce.number({ message: "Enter stock." }).int("Stock must be a whole number.").min(0, "Stock can't be negative.").max(100000),
  imageUrl,
  description: z.string().trim().min(20, "Write at least a sentence (20+ characters).").max(1200),
  tags: z.string().optional().default(""),
  isActive: z.boolean(),
});

function readProduct(formData: FormData) {
  return {
    name: String(formData.get("name") ?? ""),
    brand: String(formData.get("brand") ?? ""),
    category: String(formData.get("category") ?? ""),
    price: String(formData.get("price") ?? ""),
    stock: String(formData.get("stock") ?? ""),
    imageUrl: String(formData.get("imageUrl") ?? ""),
    description: String(formData.get("description") ?? ""),
    tags: String(formData.get("tags") ?? ""),
    isActive: formData.get("isActive") === "on",
  };
}

function parseTags(raw: string) {
  return Array.from(new Set(raw.split(",").map((t) => t.trim().toLowerCase()).filter(Boolean))).slice(0, 16);
}

export async function createProduct(_prev: AdminFormState, formData: FormData): Promise<AdminFormState> {
  try {
    await assertAdmin();
    const parsed = productSchema.safeParse(readProduct(formData));
    if (!parsed.success) return { error: "Check the highlighted fields.", fieldErrors: issuesToFields(parsed.error.issues) };
    const d = parsed.data;
    const slug = await uniqueSlug(products, slugify(`${d.brand} ${d.name}`));
    const [row] = await db
      .insert(products)
      .values({
        slug,
        name: d.name,
        brand: d.brand,
        category: d.category,
        price: Math.round(d.price * 100),
        stock: d.stock,
        imageUrl: d.imageUrl,
        description: d.description,
        tags: parseTags(d.tags),
        isActive: d.isActive,
      })
      .returning({ id: products.id, slug: products.slug });
    revalidatePath("/", "layout");
    return { ok: true, message: `Created “${d.name}”. It's live on the storefront now.`, id: row.id };
  } catch (err) {
    return authFail(err);
  }
}

export async function updateProduct(id: number, _prev: AdminFormState, formData: FormData): Promise<AdminFormState> {
  try {
    await assertAdmin();
    const parsed = productSchema.safeParse(readProduct(formData));
    if (!parsed.success) return { error: "Check the highlighted fields.", fieldErrors: issuesToFields(parsed.error.issues) };
    const d = parsed.data;
    const [row] = await db
      .update(products)
      .set({
        name: d.name,
        brand: d.brand,
        category: d.category,
        price: Math.round(d.price * 100),
        stock: d.stock,
        imageUrl: d.imageUrl,
        description: d.description,
        tags: parseTags(d.tags),
        isActive: d.isActive,
        updatedAt: new Date(),
      })
      .where(eq(products.id, z.number().int().positive().parse(id)))
      .returning({ id: products.id });
    if (!row) return { error: "That product no longer exists." };
    revalidatePath("/", "layout");
    after(() => notifyBackInStock([row.id]));
    return { ok: true, message: "Changes saved.", id: row.id };
  } catch (err) {
    return authFail(err);
  }
}

export async function adjustStock(productId: number, delta: number): Promise<ActionResult<{ stock: number }>> {
  try {
    await assertAdmin();
    const [row] = await db
      .update(products)
      .set({ stock: sql`greatest(0, ${products.stock} + ${Math.trunc(delta)})`, updatedAt: new Date() })
      .where(eq(products.id, productId))
      .returning({ stock: products.stock });
    if (!row) return { ok: false, error: "Product not found." };
    revalidatePath("/", "layout");
    if (row.stock > 0) after(() => notifyBackInStock([productId]));
    return { ok: true, data: { stock: row.stock } };
  } catch (err) {
    return { ok: false, ...authFail(err) };
  }
}

const classListSchema = z.object({
  name: z.string().trim().min(3, "Name the list.").max(80),
  gradeLabel: z.string().trim().min(2, "Add a grade or audience, e.g. Class 6.").max(40),
  stream: z.enum(["science", "commerce", "arts"]).nullable(),
  description: z.string().trim().min(20, "Describe who it's for (20+ characters).").max(600),
  imageUrl,
  isActive: z.boolean(),
  items: z
    .array(z.object({ productId: z.number().int().positive(), quantity: z.number().int().min(1).max(50) }))
    .min(2, "Add at least two products.")
    .max(30),
});

function readClassList(formData: FormData) {
  let items: unknown = [];
  try {
    items = JSON.parse(String(formData.get("items") ?? "[]"));
  } catch {}
  return {
    name: String(formData.get("name") ?? ""),
    gradeLabel: String(formData.get("gradeLabel") ?? ""),
    stream: String(formData.get("stream") ?? "") || null,
    description: String(formData.get("description") ?? ""),
    imageUrl: String(formData.get("imageUrl") ?? ""),
    isActive: formData.get("isActive") === "on",
    items,
  };
}

export async function saveClassList(id: number | null, _prev: AdminFormState, formData: FormData): Promise<AdminFormState> {
  try {
    await assertAdmin();
    const parsed = classListSchema.safeParse(readClassList(formData));
    if (!parsed.success) return { error: "Check the highlighted fields.", fieldErrors: issuesToFields(parsed.error.issues) };
    const d = parsed.data;
    const unique = Array.from(new Map(d.items.map((i) => [i.productId, i])).values());
    const savedId = await db.transaction(async (tx) => {
      let listId = id;
      if (listId) {
        const [row] = await tx
          .update(classLists)
          .set({ name: d.name, gradeLabel: d.gradeLabel, stream: d.stream, description: d.description, imageUrl: d.imageUrl, isActive: d.isActive, updatedAt: new Date() })
          .where(eq(classLists.id, listId))
          .returning({ id: classLists.id });
        if (!row) throw new Error("Class list not found");
        await tx.delete(classListItems).where(eq(classListItems.classListId, listId));
      } else {
        const slug = await uniqueSlug(classLists, slugify(d.name));
        const [row] = await tx
          .insert(classLists)
          .values({ slug, name: d.name, gradeLabel: d.gradeLabel, stream: d.stream, description: d.description, imageUrl: d.imageUrl, isActive: d.isActive })
          .returning({ id: classLists.id });
        listId = row.id;
      }
      await tx.insert(classListItems).values(unique.map((i, position) => ({ classListId: listId!, productId: i.productId, quantity: i.quantity, position })));
      return listId!;
    });
    revalidatePath("/", "layout");
    return { ok: true, message: id ? "Class list updated." : `Created “${d.name}”.`, id: savedId };
  } catch (err) {
    return authFail(err);
  }
}

export async function deleteClassList(id: number): Promise<ActionResult> {
  try {
    await assertAdmin();
    await db.delete(classLists).where(eq(classLists.id, id));
    revalidatePath("/", "layout");
    return { ok: true, message: "Class list deleted." };
  } catch (err) {
    return { ok: false, ...authFail(err) };
  }
}

export async function updateOrderStatus(orderId: string, status: string): Promise<ActionResult> {
  try {
    await assertAdmin();
    const s = z.enum(orderStatusEnum.enumValues).parse(status);
    const [row] = await db
      .update(orders)
      .set({ status: s, updatedAt: new Date() })
      .where(eq(orders.id, z.string().uuid().parse(orderId)))
      .returning({ orderNumber: orders.orderNumber });
    if (!row) return { ok: false, error: "Order not found." };
    revalidatePath("/", "layout");
    return { ok: true, message: `${row.orderNumber} marked ${s}.` };
  } catch (err) {
    return { ok: false, ...authFail(err) };
  }
}

export async function regenerateSummaries(): Promise<ActionResult<{ ai: number; fallback: number }>> {
  try {
    await assertAdmin();
    const rows = await db
      .select({ productId: reviews.productId })
      .from(reviews)
      .groupBy(reviews.productId)
      .having(gte(sql`count(*)`, SUMMARY_MIN_REVIEWS));
    let ai = 0;
    let fallback = 0;
    for (const r of rows) {
      const s = await refreshProductReviews(r.productId);
      if (s?.source === "ai") ai++;
      else fallback++;
    }
    revalidatePath("/", "layout");
    return {
      ok: true,
      message: ai ? `Regenerated ${ai} AI summaries${fallback ? ` (${fallback} used the offline summariser)` : ""}.` : "No AI provider responded — summaries were refreshed with the offline summariser.",
      data: { ai, fallback },
    };
  } catch (err) {
    return { ok: false, ...authFail(err) };
  }
}

export async function testAIConnection(): Promise<ActionResult<{ model: string | null; errors: string[]; providers: string[] }>> {
  try {
    await assertAdmin();
    const r = await probeAI();
    return { ok: true, message: r.model ? `AI is working via ${r.model}.` : "No AI provider responded.", data: r };
  } catch (err) {
    return { ok: false, ...authFail(err) };
  }
}
