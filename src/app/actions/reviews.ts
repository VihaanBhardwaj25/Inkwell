"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { products, reviews } from "@/db/schema";
import { assertUser, AuthError } from "@/lib/auth";
import { refreshProductReviews } from "@/lib/review-summary";
import type { ActionResult } from "@/lib/types";

const reviewSchema = z.object({
  productId: z.number().int().positive(),
  rating: z.number().int().min(1, "Choose a star rating.").max(5),
  title: z.string().trim().min(3, "Add a short title.").max(80, "Keep the title under 80 characters."),
  body: z.string().trim().min(10, "Tell other shoppers a little more (10+ characters).").max(1500),
});

export async function submitReview(
  input: z.input<typeof reviewSchema>,
): Promise<ActionResult<{ summaryUpdated: boolean; reviewCount: number }> & { fieldErrors?: Record<string, string> }> {
  try {
    const user = await assertUser();
    const parsed = reviewSchema.safeParse(input);
    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {};
      for (const i of parsed.error.issues) fieldErrors[String(i.path[0])] ??= i.message;
      return { ok: false, error: "Check the highlighted fields.", fieldErrors };
    }
    const { productId, rating, title, body } = parsed.data;
    const [product] = await db.select({ slug: products.slug }).from(products).where(eq(products.id, productId));
    if (!product) return { ok: false, error: "That product doesn't exist." };

    const now = new Date();
    await db
      .insert(reviews)
      .values({ productId, userId: user.id, rating, title, body })
      .onConflictDoUpdate({ target: [reviews.productId, reviews.userId], set: { rating, title, body, updatedAt: now } });

    // Recompute averages and (re)generate the "Customers say" summary right away,
    // so the shopper sees it update as soon as their review lands.
    const summary = await refreshProductReviews(productId);
    revalidatePath(`/products/${product.slug}`);
    const [{ reviewCount }] = await db.select({ reviewCount: products.reviewCount }).from(products).where(eq(products.id, productId));
    return {
      ok: true,
      message: summary ? "Review posted — the “Customers say” summary has been updated." : "Review posted. Thanks!",
      data: { summaryUpdated: Boolean(summary), reviewCount },
    };
  } catch (err) {
    if (err instanceof AuthError) return { ok: false, error: "Log in to write a review.", needsLogin: true };
    console.error("[submitReview]", err);
    return { ok: false, error: "We couldn't post your review. Try again." };
  }
}
