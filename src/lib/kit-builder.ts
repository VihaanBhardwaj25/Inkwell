import "server-only";
import { and, asc, eq, gt, lte } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { products } from "@/db/schema";
import { generateStructured } from "./ai";

export type KitItem = {
  productId: number;
  slug: string;
  name: string;
  brand: string;
  category: string;
  imageUrl: string;
  unitPrice: number;
  quantity: number;
  stock: number;
  reason: string;
};

export type Kit = {
  title: string;
  summary: string;
  items: KitItem[];
  total: number;
  budget: number | null;
  source: "ai" | "fallback";
  model: string | null;
  query: string;
};

const DEFAULT_BUDGET = 150000; // ₹1,500 when the shopper doesn't name one

/** Pulls a rupee budget out of phrases like "under Rs 1,000", "₹600", "below 1.5k", "budget 750". */
export function parseBudget(text: string): number | null {
  const t = text.toLowerCase().replace(/,/g, "");
  const patterns = [
    /(?:₹|rs\.?|inr)\s*(\d+(?:\.\d+)?)\s*(k)?/,
    /(\d+(?:\.\d+)?)\s*(k)?\s*(?:₹|rs\.?|inr|rupees?|\/-)/,
    /(?:under|below|within|budget(?: of)?|max(?:imum)?|upto|up to|less than|for)\s*(\d+(?:\.\d+)?)\s*(k)?\b/,
  ];
  for (const re of patterns) {
    const m = t.match(re);
    if (m) {
      const n = parseFloat(m[1]) * (m[2] ? 1000 : 1);
      if (n >= 20 && n <= 200000) return Math.round(n * 100);
    }
  }
  return null;
}

const kitSchema = z.object({
  title: z.string().describe("A short, friendly kit name, e.g. 'Watercolour First Steps Kit'."),
  summary: z.string().describe("One or two sentences explaining how the kit fits the request."),
  items: z
    .array(
      z.object({
        productId: z.number().int().describe("Must be an id from the catalogue list."),
        quantity: z.number().int().describe("Units of this product, usually 1."),
        reason: z.string().describe("One short sentence: why this item was chosen for this request."),
      }),
    )
    .describe("3 to 8 items."),
});

type Candidate = typeof products.$inferSelect;

export async function buildKit(query: string): Promise<Kit> {
  const cleanQuery = query.trim().slice(0, 300);
  const parsedBudget = parseBudget(cleanQuery);
  const budget = parsedBudget ?? DEFAULT_BUDGET;

  const pool = await db
    .select()
    .from(products)
    .where(and(eq(products.isActive, true), gt(products.stock, 0), lte(products.price, budget)))
    .orderBy(asc(products.category), asc(products.price));

  if (pool.length === 0) {
    return {
      title: "No kit under that budget",
      summary: "Nothing in stock fits that budget. Try a higher amount.",
      items: [],
      total: 0,
      budget: parsedBudget,
      source: "fallback",
      model: null,
      query: cleanQuery,
    };
  }

  const catalogue = pool
    .map(
      (p) =>
        `${p.id} | ${p.brand} ${p.name} | ${p.category} | ₹${p.price / 100} | stock ${p.stock} | ${p.tags
          .filter((t) => !t.startsWith("kind:"))
          .join(", ")} | ${p.description.slice(0, 110)}`,
    )
    .join("\n");

  const ai = await generateStructured({
    schema: kitSchema,
    temperature: 0.4,
    timeoutMs: 30_000,
    system:
      "You are InkWell's kit curator — an expert in Indian school and art supplies. Build the most useful kit for the " +
      "shopper's request using ONLY products from the catalogue (id | name | category | price | stock | tags | description). " +
      `Hard rules: the sum of price × quantity must be at most ₹${budget / 100}; quantity must not exceed stock; ` +
      "never pick two near-identical items; prefer covering every need in the request over buying duplicates; use quantity > 1 " +
      "only when the request implies it (e.g. a class, a pack for siblings). Aim for 3–8 items and use most of the budget sensibly " +
      "without exceeding it. Each reason is one plain sentence a parent or student would understand.",
    prompt: `Request: "${cleanQuery}"\nBudget: ₹${budget / 100}${parsedBudget ? "" : " (no budget given — keep it sensible)"}\n\nCatalogue:\n${catalogue}`,
  });

  const byId = new Map(pool.map((p) => [p.id, p]));
  if (ai) {
    const items = repair(
      ai.data.items.map((i) => ({ productId: i.productId, quantity: i.quantity, reason: i.reason })),
      byId,
      budget,
    );
    if (items.length > 0) {
      return {
        title: ai.data.title.trim() || "Your InkWell kit",
        summary: ai.data.summary.trim(),
        items,
        total: items.reduce((s, i) => s + i.unitPrice * i.quantity, 0),
        budget: parsedBudget,
        source: "ai",
        model: ai.model,
        query: cleanQuery,
      };
    }
  }

  const fallback = heuristicKit(cleanQuery, pool, budget);
  return { ...fallback, budget: parsedBudget, source: "fallback", model: null, query: cleanQuery };
}

/** Enforces catalogue membership, stock and budget on whatever the model returned. */
function repair(
  raw: { productId: number; quantity: number; reason: string }[],
  byId: Map<number, Candidate>,
  budget: number,
): KitItem[] {
  const seen = new Set<number>();
  const items: KitItem[] = [];
  for (const r of raw) {
    const p = byId.get(r.productId);
    if (!p || seen.has(p.id)) continue;
    seen.add(p.id);
    items.push(toItem(p, Math.max(1, Math.min(r.quantity || 1, p.stock, 20)), r.reason));
  }
  let total = items.reduce((s, i) => s + i.unitPrice * i.quantity, 0);
  while (total > budget && items.length) {
    const multi = items.filter((i) => i.quantity > 1).sort((a, b) => b.unitPrice - a.unitPrice)[0];
    if (multi) multi.quantity -= 1;
    else items.pop();
    total = items.reduce((s, i) => s + i.unitPrice * i.quantity, 0);
  }
  return items.slice(0, 8);
}

function toItem(p: Candidate, quantity: number, reason: string): KitItem {
  return {
    productId: p.id,
    slug: p.slug,
    name: p.name,
    brand: p.brand,
    category: p.category,
    imageUrl: p.imageUrl,
    unitPrice: p.price,
    quantity,
    stock: p.stock,
    reason: reason.trim(),
  };
}

/* ------------------------------------------------------------------------- */
/* Deterministic fallback curator (used only when no LLM provider responds). */

const INTENTS: { words: RegExp; tags: string[]; title: string }[] = [
  { words: /water ?colou?r|aquarelle|wash/, tags: ["watercolour", "brush", "painting-paper"], title: "Watercolour Starter Kit" },
  { words: /acrylic|canvas/, tags: ["acrylic", "canvas", "brush", "palette"], title: "Acrylic Painting Kit" },
  { words: /sketch|drawing|draw|charcoal|shading|graphite/, tags: ["sketching", "eraser", "sketchbook", "charcoal"], title: "Sketching Starter Kit" },
  { words: /callig|lettering|brush pen|journal|bullet/, tags: ["lettering", "journaling", "fineliner"], title: "Lettering & Journaling Kit" },
  { words: /exam|board|class (9|10|11|12)|revision|study/, tags: ["exam", "geometry", "pen", "calculator", "highlighter"], title: "Exam Essentials Kit" },
  { words: /geometry|math|maths|compass|protractor/, tags: ["geometry", "ruler", "pencil"], title: "Geometry & Maths Kit" },
  { words: /class [1-5]\b|primary|kid|child|kindergarten|nursery/, tags: ["primary", "crayons", "pencil", "eraser", "notebook"], title: "Primary School Kit" },
  { words: /class [6-8]\b|middle school/, tags: ["school", "geometry", "notebook", "colour-pencils"], title: "Middle School Kit" },
  { words: /college|university|notes|office|work/, tags: ["notes", "pen", "notebook", "highlighter"], title: "Study & Notes Kit" },
  { words: /colou?ring|pastel|crayon/, tags: ["colour-pencils", "oil-pastel", "crayons"], title: "Colouring Kit" },
  { words: /fountain|ink/, tags: ["fountain-pen", "ink"], title: "Fountain Pen Kit" },
];

function heuristicKit(query: string, pool: Candidate[], budget: number) {
  const q = query.toLowerCase();
  const matched = INTENTS.filter((i) => i.words.test(q));
  const wanted = new Set(matched.flatMap((i) => i.tags));
  const words = q.split(/[^a-z0-9]+/).filter((w) => w.length > 3);

  const scored = pool
    .map((p) => {
      const hay = `${p.name} ${p.brand} ${p.description} ${p.tags.join(" ")}`.toLowerCase();
      let score = 0;
      const hits: string[] = [];
      for (const t of p.tags) if (wanted.has(t)) { score += 4; hits.push(t); }
      for (const w of words) if (hay.includes(w)) score += 1;
      score += p.ratingAvg / 5;
      return { p, score, hits };
    })
    .filter((x) => x.score > 1)
    .sort((a, b) => b.score - a.score);

  const kinds = new Set<string>();
  const items: KitItem[] = [];
  let total = 0;
  for (const { p, hits } of scored) {
    const kind = p.tags.find((t) => t.startsWith("kind:")) ?? `id:${p.id}`;
    if (kinds.has(kind) || total + p.price > budget) continue;
    kinds.add(kind);
    total += p.price;
    const why = hits.length
      ? `Covers the ${hits.map((h) => h.replace(/-/g, " ")).join(" and ")} part of your request.`
      : `A well-rated ${p.category} essential that fits your budget.`;
    items.push(toItem(p, 1, why));
    if (items.length >= 7) break;
  }
  const title = matched[0]?.title ?? "InkWell Essentials Kit";
  return {
    title,
    summary: `Matched to the keywords in your request and kept within ₹${budget / 100}, using only in-stock items.`,
    items,
    total,
  };
}
