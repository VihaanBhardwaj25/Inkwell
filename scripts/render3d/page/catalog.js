/** Catalogue data (from scripts/seed-data.ts, served by render.mjs as /catalog.json). */
let CAT = { products: [], classLists: [] };
export const setCatalog = (c) => (CAT = c);
export const catalog = () => CAT;
export const product = (slug) => {
  const p = CAT.products.find((x) => x.slug === slug);
  if (!p) throw new Error(`unknown product ${slug}`);
  return p;
};
export const firstOfKind = (kind) => CAT.products.find((p) => p.art.kind === kind);
