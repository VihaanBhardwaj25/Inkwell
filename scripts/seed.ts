/**
 * Idempotent seed. Runs on every Vercel build (after migrations); does nothing if the
 * catalogue already exists. Pass --force to wipe and reseed (local development only).
 *
 *   npx tsx --conditions=react-server scripts/seed.ts [--force]
 */
import "dotenv/config";
import bcrypt from "bcryptjs";
import { and, count, eq, inArray, isNull, ne, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "../src/db/schema";
import { priceCart, priceLine } from "../src/lib/pricing";
import { CLASS_LISTS, DEMO_USERS, PRODUCTS, REVIEWERS, REVIEWS, SEED_ORDERS } from "./seed-data";

const DAY = 86_400_000;
const ago = (days: number, hourOffset = 0) => new Date(Date.now() - days * DAY + hourOffset * 3_600_000);

async function main() {
  const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
  if (!url) {
    console.log("[seed] DATABASE_URL not set — skipping.");
    return;
  }
  const force = process.argv.includes("--force");
  const pool = new Pool({ connectionString: url, max: 2 });
  const db = drizzle(pool, { schema });

  // Databases seeded earlier keep the demo admin's display name in step with seed-data (idempotent).
  const renamed = await db
    .update(schema.users)
    .set({ name: DEMO_USERS.admin.name })
    .where(and(eq(schema.users.email, DEMO_USERS.admin.email), ne(schema.users.name, DEMO_USERS.admin.name)))
    .returning({ id: schema.users.id });
  if (renamed.length) console.log(`[seed] demo admin renamed to "${DEMO_USERS.admin.name}"`);

  const [{ n }] = await db.select({ n: count() }).from(schema.products);
  if (n > 0 && !force) {
    await syncCatalogue(db);
    console.log(`[seed] catalogue already present (${n} products) — skipping full seed.`);
    await pool.end();
    return;
  }
  if (force) {
    if (process.env.VERCEL_ENV === "production") throw new Error("Refusing to --force reseed production.");
    await db.execute(sql`truncate table review_summaries, reviews, order_items, orders, cart_items, carts,
      class_list_items, class_lists, products, sessions, users restart identity cascade`);
    console.log("[seed] wiped existing data");
  }

  const t0 = Date.now();

  /* Users ----------------------------------------------------------------- */
  const hash = (pw: string) => bcrypt.hash(pw, 10);
  const randomPw = () => `${Math.random().toString(36).slice(2)}A!9${Math.random().toString(36).slice(2)}`;
  const [admin] = await db
    .insert(schema.users)
    .values({ ...DEMO_USERS.admin, passwordHash: await hash(DEMO_USERS.admin.password), role: "admin", createdAt: ago(120) })
    .returning();
  const [shopper] = await db
    .insert(schema.users)
    .values({ ...DEMO_USERS.shopper, passwordHash: await hash(DEMO_USERS.shopper.password), createdAt: ago(100) })
    .returning();
  const [student] = await db
    .insert(schema.users)
    .values({ ...DEMO_USERS.student, passwordHash: await hash(DEMO_USERS.student.password), createdAt: ago(60) })
    .returning();
  const reviewers = await db
    .insert(schema.users)
    .values(await Promise.all(REVIEWERS.map(async (r, i) => ({ ...r, passwordHash: await hash(randomPw()), createdAt: ago(110 - i * 7) }))))
    .returning();
  void admin;

  /* Products -------------------------------------------------------------- */
  const inserted = await db
    .insert(schema.products)
    .values(
      PRODUCTS.map((p) => ({
        slug: p.slug,
        name: p.name,
        brand: p.brand,
        category: p.category,
        description: p.description,
        price: p.price * 100,
        stock: p.stock,
        imageUrl: `/products/${p.slug}.webp`,
        tags: p.tags,
        createdAt: ago(p.daysAgo),
        updatedAt: ago(p.daysAgo),
      })),
    )
    .returning();
  const bySlug = new Map(inserted.map((p) => [p.slug, p]));
  const get = (slug: string) => {
    const p = bySlug.get(slug);
    if (!p) throw new Error(`Unknown product slug in seed: ${slug}`);
    return p;
  };

  /* Class lists ----------------------------------------------------------- */
  for (const [i, cl] of CLASS_LISTS.entries()) {
    const [row] = await db
      .insert(schema.classLists)
      .values({
        slug: cl.slug,
        name: cl.name,
        gradeLabel: cl.gradeLabel,
        stream: cl.stream ?? null,
        description: cl.description,
        imageUrl: `/class-lists/${cl.slug}.webp`,
        createdAt: ago(30 - i),
      })
      .returning();
    await db
      .insert(schema.classListItems)
      .values(cl.items.map((it, pos) => ({ classListId: row.id, productId: get(it.slug).id, quantity: it.quantity, position: pos })));
  }

  /* Reviews --------------------------------------------------------------- */
  for (const [slug, list] of Object.entries(REVIEWS)) {
    const product = get(slug);
    await db.insert(schema.reviews).values(
      list.map((r, i) => ({
        productId: product.id,
        userId: r.by === "shopper" ? shopper.id : reviewers[r.by].id,
        rating: r.rating,
        title: r.title,
        body: r.body,
        createdAt: ago(r.daysAgo, i),
        updatedAt: ago(r.daysAgo, i),
      })),
    );
  }

  /* Orders ---------------------------------------------------------------- */
  const owners = { shopper, student };
  for (const [i, o] of SEED_ORDERS.entries()) {
    const owner = owners[o.user];
    const lines = o.items.map((it) => ({ product: get(it.slug), quantity: it.quantity }));
    const totals = priceCart(
      lines.map((l) => ({ unitPrice: l.product.price, quantity: l.quantity })),
      { labelName: o.labelName },
    );
    const created = ago(o.daysAgo, -3);
    const stamp = created.toISOString().slice(2, 10).replace(/-/g, "");
    const [order] = await db
      .insert(schema.orders)
      .values({
        orderNumber: `IW-${stamp}-${(4821 + i * 397).toString(36).toUpperCase()}`,
        userId: owner.id,
        status: o.status,
        itemsSubtotal: totals.itemsSubtotal,
        bulkDiscount: totals.bulkDiscount,
        labelName: o.labelName,
        labelFee: totals.labelFee,
        shippingFee: totals.shippingFee,
        total: totals.total,
        fullName: owner.name,
        phone: o.address.phone,
        addressLine1: o.address.line1,
        addressLine2: o.address.line2 || null,
        city: o.address.city,
        state: o.address.state,
        pincode: o.address.pincode,
        paymentMethod: "Test card •••• 4242",
        paymentRef: `SIM-${stamp}${i}${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
        createdAt: created,
        updatedAt: created,
      })
      .returning();
    await db.insert(schema.orderItems).values(
      lines.map((l) => {
        const priced = priceLine(l.product.price, l.quantity);
        return {
          orderId: order.id,
          productId: l.product.id,
          name: l.product.name,
          brand: l.product.brand,
          imageUrl: l.product.imageUrl,
          unitPrice: l.product.price,
          quantity: l.quantity,
          discount: priced.discount,
          lineTotal: priced.total,
        };
      }),
    );
  }

  /* Rating aggregates + "Customers say" summaries --------------------------- */
  const { summarise, SUMMARY_MIN_REVIEWS } = await import("../src/lib/review-summary");
  for (const slug of Object.keys(REVIEWS)) {
    const product = get(slug);
    const rows = await db
      .select({ rating: schema.reviews.rating, title: schema.reviews.title, body: schema.reviews.body })
      .from(schema.reviews)
      .where(eq(schema.reviews.productId, product.id))
      .orderBy(schema.reviews.createdAt);
    const mean = rows.reduce((s, r) => s + r.rating, 0) / rows.length;
    await db
      .update(schema.products)
      .set({ reviewCount: rows.length, ratingAvg: Math.round(mean * 10) / 10 })
      .where(eq(schema.products.id, product.id));
    if (rows.length >= SUMMARY_MIN_REVIEWS) {
      const s = await summarise(product, rows);
      await db.insert(schema.reviewSummaries).values({
        productId: product.id,
        summary: s.summary,
        tags: s.tags,
        reviewCount: rows.length,
        source: s.source,
        model: s.model,
      });
      console.log(`[seed] summary for ${slug}: ${s.source}${s.model ? ` (${s.model})` : ""}`);
    }
  }

  console.log(
    `[seed] done in ${Date.now() - t0}ms — ${inserted.length} products, ${CLASS_LISTS.length} class lists, ` +
      `${reviewers.length + 3} users, ${SEED_ORDERS.length} orders`,
  );
  await pool.end();
  void student;
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("[seed] failed", err);
    process.exit(1);
  });

/**
 * Brings an already-seeded database up to date with seed-data without touching anything an admin
 * may have edited: adds products and class lists that don't exist yet (matched by slug), and tags
 * existing college kits with their stream if they have none. Safe to run on every deploy.
 */
async function syncCatalogue(db: ReturnType<typeof drizzle<typeof schema>>) {
  const existing = new Set((await db.select({ slug: schema.products.slug }).from(schema.products)).map((r) => r.slug));
  const missing = PRODUCTS.filter((p) => !existing.has(p.slug));
  if (missing.length) {
    await db.insert(schema.products).values(
      missing.map((p) => ({
        slug: p.slug,
        name: p.name,
        brand: p.brand,
        category: p.category,
        description: p.description,
        price: p.price * 100,
        stock: p.stock,
        imageUrl: `/products/${p.slug}.webp`,
        tags: p.tags,
        createdAt: ago(p.daysAgo),
        updatedAt: ago(p.daysAgo),
      })),
    );
    console.log(`[seed] sync: added ${missing.length} new products`);
  }

  const lists = await db.select({ id: schema.classLists.id, slug: schema.classLists.slug, stream: schema.classLists.stream }).from(schema.classLists);
  const bySlug = new Map(lists.map((l) => [l.slug, l]));
  const needed = CLASS_LISTS.flatMap((cl) => cl.items.map((i) => i.slug));
  const prodRows = await db.select({ id: schema.products.id, slug: schema.products.slug }).from(schema.products).where(inArray(schema.products.slug, needed));
  const pid = new Map(prodRows.map((r) => [r.slug, r.id]));
  for (const cl of CLASS_LISTS) {
    const row = bySlug.get(cl.slug);
    if (!row) {
      const [created] = await db
        .insert(schema.classLists)
        .values({ slug: cl.slug, name: cl.name, gradeLabel: cl.gradeLabel, stream: cl.stream ?? null, description: cl.description, imageUrl: `/class-lists/${cl.slug}.webp` })
        .returning({ id: schema.classLists.id });
      await db.insert(schema.classListItems).values(
        cl.items.filter((i) => pid.has(i.slug)).map((it, pos) => ({ classListId: created.id, productId: pid.get(it.slug)!, quantity: it.quantity, position: pos })),
      );
      console.log(`[seed] sync: added class list ${cl.slug}`);
    } else if (cl.stream && !row.stream) {
      await db
        .update(schema.classLists)
        .set({ stream: cl.stream, gradeLabel: cl.gradeLabel })
        .where(and(eq(schema.classLists.id, row.id), isNull(schema.classLists.stream)));
      console.log(`[seed] sync: tagged ${cl.slug} as ${cl.stream}`);
    }
  }
}
