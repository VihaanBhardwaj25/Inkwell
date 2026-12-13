import { eq } from "drizzle-orm";
import { CheckCircle2 } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { updateProduct } from "@/app/actions/admin";
import { PageHeader, StatusDot } from "@/components/admin/admin-ui";
import { ProductForm } from "@/components/admin/product-form";
import { db } from "@/db";
import { products } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { categoryLabel } from "@/lib/catalog";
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
        <div
          className="mb-6 flex animate-fade-up items-start gap-3 rounded-[18px] bg-success/[0.07] p-4 text-[15px] ring-1 ring-inset ring-success/15"
          role="status"
          data-testid="product-created"
        >
          <CheckCircle2 size={20} className="mt-px shrink-0 text-success" aria-hidden />
          <p className="min-w-0">
            <b className="font-semibold">{p.name}</b> {p.isActive ? "is live on the storefront." : "was created and is hidden from the shop."}{" "}
            <Link href={`/products/${p.slug}`} className="link link-chevron whitespace-nowrap">
              View it in the shop
            </Link>
          </p>
        </div>
      )}
      <PageHeader
        title="Edit product"
        back={{ href: "/admin/products", label: "Products" }}
        description={
          <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="inline-flex items-center gap-1.5">
              <StatusDot tone={p.isActive ? "success" : "neutral"} />
              {p.isActive ? "Live" : "Hidden"}
            </span>
            <span className="text-ink-3">·</span>
            <span>
              {p.brand} · {categoryLabel(p.category)}
            </span>
            <span className="text-ink-3">·</span>
            <span>Updated {p.updatedAt.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" })}</span>
          </span>
        }
      />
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
