import type { Metadata } from "next";
import { createProduct } from "@/app/actions/admin";
import { ProductForm } from "@/components/admin/product-form";
import { requireAdmin } from "@/lib/auth";
import { getGallery } from "@/lib/gallery";

export const metadata: Metadata = { title: "New product" };

export default async function NewProductPage() {
  await requireAdmin("/admin/products/new");
  return (
    <div>
      <h1 className="mb-6 text-[2.4rem] leading-tight">Add a product</h1>
      <ProductForm
        action={createProduct}
        mode="create"
        gallery={await getGallery()}
        initial={{ name: "", brand: "", category: "", price: "", stock: "", imageUrl: "", description: "", tags: "", isActive: true }}
      />
    </div>
  );
}
