import { asc } from "drizzle-orm";
import type { Metadata } from "next";
import { saveClassList } from "@/app/actions/admin";
import { PageHeader } from "@/components/admin/admin-ui";
import { ClassListForm } from "@/components/admin/class-list-form";
import { db } from "@/db";
import { products } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { getClassListGallery } from "@/lib/gallery";

export const metadata: Metadata = { title: "New class list" };

export default async function NewClassList() {
  await requireAdmin("/admin/class-lists/new");
  const all = await db
    .select({
      id: products.id,
      name: products.name,
      brand: products.brand,
      price: products.price,
      stock: products.stock,
      imageUrl: products.imageUrl,
      category: products.category,
    })
    .from(products)
    .orderBy(asc(products.brand));
  return (
    <div>
      <PageHeader
        title="New class list"
        description="A ready-made kit parents can add to their cart in one tap."
        back={{ href: "/admin/class-lists", label: "Class lists" }}
      />
      <ClassListForm
        action={saveClassList.bind(null, null)}
        mode="create"
        products={all}
        gallery={await getClassListGallery()}
        initial={{ name: "", gradeLabel: "", stream: null, description: "", imageUrl: "", isActive: true, items: [] }}
      />
    </div>
  );
}
