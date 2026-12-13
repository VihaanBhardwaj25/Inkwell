import "server-only";
import { avg, count, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { products, reviews, reviewSummaries } from "@/db/schema";
import { generateStructured } from "./ai";

export const SUMMARY_MIN_REVIEWS = 3;

const summarySchema = z.object({
  summary: z.string().describe("2–3 concise sentences synthesising what customers say."),
  tags: z
    .array(z.string())
    .describe('3–4 short attribute tags in the form "Attribute: value", e.g. "Ink: smooth".'),
});

type ReviewInput = { rating: number; title: string; body: string };

/** Recomputes rating aggregates and (re)generates the "Customers say" summary. */
export async function refreshProductReviews(productId: number) {
  const [agg] = await db
    .select({ n: count(), mean: avg(reviews.rating) })
    .from(reviews)
    .where(eq(reviews.productId, productId));
  const n = Number(agg?.n ?? 0);
  const mean = n ? Number(agg?.mean ?? 0) : 0;
  await db
    .update(products)
    .set({ reviewCount: n, ratingAvg: Math.round(mean * 10) / 10 })
    .where(eq(products.id, productId));

  if (n < SUMMARY_MIN_REVIEWS) {
    await db.delete(reviewSummaries).where(eq(reviewSummaries.productId, productId));
    return null;
  }

  const [product] = await db
    .select({ name: products.name, brand: products.brand, category: products.category })
    .from(products)
    .where(eq(products.id, productId));
  const rows = await db
    .select({ rating: reviews.rating, title: reviews.title, body: reviews.body })
    .from(reviews)
    .where(eq(reviews.productId, productId))
    .orderBy(reviews.createdAt);

  const result = await summarise(product, rows);
  const values = {
    productId,
    summary: result.summary,
    tags: result.tags,
    reviewCount: n,
    source: result.source,
    model: result.model,
    updatedAt: new Date(),
  };
  await db
    .insert(reviewSummaries)
    .values(values)
    .onConflictDoUpdate({ target: reviewSummaries.productId, set: values });
  return values;
}

export async function summarise(
  product: { name: string; brand: string; category: string } | undefined,
  rows: ReviewInput[],
): Promise<{ summary: string; tags: string[]; source: "ai" | "fallback"; model: string | null }> {
  const reviewText = rows
    .map((r, i) => `Review ${i + 1} (${r.rating}/5) — ${r.title}: ${r.body}`)
    .join("\n");
  const ai = await generateStructured({
    schema: summarySchema,
    temperature: 0.3,
    timeoutMs: 20_000,
    system:
      "You write the 'Customers say' box on an Indian stationery store's product page. " +
      "Synthesise only what reviewers actually said — never invent claims. Write 2–3 short, neutral sentences " +
      "in plain British/Indian English, mentioning both praise and any recurring complaints. Then give 3–4 tags, " +
      'each "Attribute: value" with a one- or two-word value (e.g. "Ink: smooth", "Paper: thick", "Grip: comfortable", "Value: excellent"). ' +
      "Attributes must fit the product type.",
    prompt: `Product: ${product?.brand ?? ""} ${product?.name ?? ""} (category: ${product?.category ?? ""})\n\n${reviewText}`,
  });
  if (ai) {
    const tags = ai.data.tags
      .map((t) => t.trim())
      .filter(Boolean)
      .slice(0, 4);
    const sentences = ai.data.summary.trim();
    if (sentences && tags.length >= 2) return { summary: sentences, tags, source: "ai", model: ai.model };
  }
  return { ...fallbackSummary(rows), source: "fallback", model: null };
}

/* ------------------------------------------------------------------------- */
/* Local extractive summariser — used only when no LLM provider is reachable. */

const ATTRIBUTES: { name: string; words: RegExp; good: string[]; bad: string[] }[] = [
  { name: "Ink", words: /\b(ink|flow|skips?|smudges?|bleeds?)\b/i, good: ["smooth", "dark", "bold", "consistent", "vibrant"], bad: ["smudgy", "bleeds"] },
  { name: "Nib", words: /\b(nib|tip|point)\b/i, good: ["smooth", "fine", "sharp", "flexible", "durable"], bad: ["scratchy", "soft"] },
  { name: "Paper", words: /\b(paper|pages?|sheets?|gsm)\b/i, good: ["thick", "smooth", "silky", "bright", "creamy"], bad: ["thin", "loose"] },
  { name: "Grip", words: /\b(grip|hold)\b/i, good: ["comfortable", "light", "ergonomic"], bad: ["slippery"] },
  { name: "Colours", words: /\b(colou?rs?|shades?|pigment)\b/i, good: ["vibrant", "bright", "rich", "lovely", "soft"], bad: ["chalky", "dull"] },
  { name: "Blending", words: /\b(blend\w*|layer\w*)\b/i, good: ["smooth", "easy", "beautiful"], bad: ["limited", "patchy"] },
  { name: "Lead", words: /\b(lead|graphite)\b/i, good: ["dark", "smooth", "consistent", "strong"], bad: ["breaks", "faint"] },
  { name: "Build", words: /\b(build|sturdy|durable|tin|binding|cover|body|buttons?|screw)\b/i, good: ["sturdy", "durable", "solid"], bad: ["flimsy", "loose", "light"] },
  { name: "Value", words: /\b(price|value|worth|money|affordable|expensive|pricey)\b/i, good: ["excellent", "great", "affordable"], bad: ["pricey", "expensive"] },
];
const POSITIVE =
  /\b(smooth|great|excellent|love|loved|lovely|perfect|vibrant|sturdy|comfortable|rich|bright|crisp|consistent|thick|durable|affordable|worth|good|nice|best|easy|clean|dark|sharp|silky)\b/i;
const NEGATIVE =
  /\b(scratchy|skips?|smudges?|bleeds?|flimsy|thin|breaks?|broke|loose|loosened|expensive|pricey|dull|chalky|patchy|leaks?|faded|weak|poor|bends?|sheds?)\b/i;

export function fallbackSummary(rows: ReviewInput[]): { summary: string; tags: string[] } {
  const n = rows.length;
  const mean = rows.reduce((s, r) => s + r.rating, 0) / Math.max(n, 1);
  const sentences = rows.flatMap((r) => `${r.title}. ${r.body}`.split(/(?<=[.!?])\s+/));
  const found: { name: string; value: string; hits: number; positive: boolean }[] = [];

  for (const attr of ATTRIBUTES) {
    const hits = sentences.filter((s) => attr.words.test(s));
    if (!hits.length) continue;
    const text = hits.join(" ").toLowerCase();
    const tally = (words: string[]) =>
      words
        .map((w) => ({ w, c: (text.match(new RegExp(`\\b${w}\\b`, "g")) ?? []).length }))
        .filter((x) => x.c > 0)
        .sort((a, b) => b.c - a.c);
    const good = tally(attr.good);
    const bad = tally(attr.bad);
    const pos = hits.filter((s) => POSITIVE.test(s)).length;
    const neg = hits.filter((s) => NEGATIVE.test(s)).length;
    const positive = pos >= neg;
    const value = positive ? (good[0]?.w ?? "good") : (bad[0]?.w ?? "mixed");
    found.push({ name: attr.name, value, hits: hits.length, positive });
  }

  const ranked = found.sort((a, b) => b.hits - a.hits);
  const tags = ranked.slice(0, 4).map((t) => `${t.name}: ${t.value}`);
  if (tags.length < 3) tags.push(`Rating: ${mean.toFixed(1)}/5`);
  const praised = ranked.filter((t) => t.positive).map((t) => t.name.toLowerCase());
  const concerns = ranked.filter((t) => !t.positive).map((t) => t.name.toLowerCase());

  const tone = mean >= 4.3 ? "Shoppers are very happy with this item" : mean >= 3.5 ? "Most shoppers like this item" : "Opinions on this item are mixed";
  let summary = `${tone}, rating it ${mean.toFixed(1)} out of 5 across ${n} reviews.`;
  if (praised.length) summary += ` Reviewers most often praise the ${listJoin(praised.slice(0, 3))}.`;
  if (concerns.length) summary += ` A few mention concerns about the ${listJoin(concerns.slice(0, 2))}.`;
  return { summary, tags: tags.slice(0, 4) };
}

function listJoin(items: string[]) {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}
