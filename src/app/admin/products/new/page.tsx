import type { Metadata } from "next";
import { createProduct } from "@/app/actions/admin";
import { PageHeader } from "@/components/admin/admin-ui";
import { ProductForm } from "@/components/admin/product-form";
import { requireAdmin } from "@/lib/auth";
import { getGallery } from "@/lib/gallery";

export const metadata: Metadata = { title: "New product" };

export default async function NewProductPage() {
  await requireAdmin("/admin/products/new");
  return (
    <div>
      <PageHeader
        title="Add a product"
        description="It goes live in the shop as soon as you create it."
        back={{ href: "/admin/products", label: "Products" }}
      />
      <ProductForm
        action={createProduct}
        mode="create"
        gallery={await getGallery()}
        initial={{ name: "", brand: "", category: "", price: "", stock: "", imageUrl: "", description: "", tags: "", isActive: true }}
      />
    </div>
  );
}
