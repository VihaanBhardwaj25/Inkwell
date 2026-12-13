import { eq } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { updateProduct } from "@/app/actions/admin";
import { ProductForm } from "@/components/admin/product-form";
import { db } from "@/db";
import { products } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { getGallery } from "@/lib/gallery";

export const metadata: Metadata = { title: "Edit product" };

export default async function EditProductPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ created?: string }> }) {
  const { id } = await params;
  await requireAdmin(`/admin/products/${id}`);
  const { created } = await searchParams;
  const pid = Number(id);
  if (!Number.isInteger(pid)) notFound();
  const [p] = await db.select().from(products).where(eq(products.id, pid));
  if (!p) notFound();
  return (
    <div>
      {created && (
        <div className="mb-5 rounded-[16px] bg-[color:var(--color-viridian)]/10 p-4 text-sm" role="status" data-testid="product-created">
          <b>{p.name}</b> is live on the storefront.{" "}
          <Link href={`/products/${p.slug}`} className="font-semibold text-[color:var(--color-cobalt)] hover:underline">
            View it in the shop
          </Link>
        </div>
      )}
      <h1 className="mb-6 text-[2.4rem] leading-tight">Edit product</h1>
      <ProductForm
        action={updateProduct.bind(null, p.id)}
        mode="edit"
        viewHref={`/products/${p.slug}`}
        gallery={await getGallery()}
        initial={{
          name: p.name,
          brand: p.brand,
          category: p.category,
          price: String(p.price / 100),
          stock: String(p.stock),
          imageUrl: p.imageUrl,
          description: p.description,
          tags: p.tags.join(", "),
          isActive: p.isActive,
        }}
      />
    </div>
  );
}
