import type { Category, OrderStatus } from "@/db/schema";

export const CATEGORIES: { slug: Category; label: string; blurb: string; pigment: string }[] = [
  { slug: "writing", label: "Writing", blurb: "Pens, pencils, inks and highlighters", pigment: "var(--color-cobalt)" },
  { slug: "paper", label: "Paper", blurb: "Notebooks, sketchbooks and pads", pigment: "var(--color-ochre)" },
  { slug: "art", label: "Art", blurb: "Paints, pastels, brushes and canvas", pigment: "var(--color-terracotta)" },
  { slug: "school", label: "School", blurb: "Geometry, erasers, glue and more", pigment: "var(--color-viridian)" },
];

export function categoryLabel(slug: string) {
  return CATEGORIES.find((c) => c.slug === slug)?.label ?? slug;
}

export const SORTS = [
  { value: "featured", label: "Featured" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
  { value: "rating", label: "Top rated" },
  { value: "newest", label: "Newest" },
] as const;
export type SortValue = (typeof SORTS)[number]["value"];

export const ORDER_STATUSES: { value: OrderStatus; label: string }[] = [
  { value: "placed", label: "Placed" },
  { value: "packed", label: "Packed" },
  { value: "shipped", label: "Shipped" },
  { value: "delivered", label: "Delivered" },
  { value: "cancelled", label: "Cancelled" },
];

export function stockState(stock: number): { label: string; tone: "ok" | "low" | "out" } {
  if (stock <= 0) return { label: "Out of stock", tone: "out" };
  if (stock <= 10) return { label: `Only ${stock} left`, tone: "low" };
  return { label: "In stock", tone: "ok" };
}
