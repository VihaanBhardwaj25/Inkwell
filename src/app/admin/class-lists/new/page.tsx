import { asc } from "drizzle-orm";
import type { Metadata } from "next";
import { saveClassList } from "@/app/actions/admin";
import { ClassListForm } from "@/components/admin/class-list-form";
import { db } from "@/db";
import { products } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { getClassListGallery } from "@/lib/gallery";

export const metadata: Metadata = { title: "New class list" };

export default async function NewClassList() {
  await requireAdmin("/admin/class-lists/new");
  const all = await db
    .select({ id: products.id, name: products.name, brand: products.brand, price: products.price, stock: products.stock, imageUrl: products.imageUrl, category: products.category })
    .from(products)
    .orderBy(asc(products.brand));
  return (
    <div>
      <h1 className="mb-6 text-[2.4rem] leading-tight">New class list</h1>
      <ClassListForm
        action={saveClassList.bind(null, null)}
        mode="create"
        products={all}
        gallery={await getClassListGallery()}
        initial={{ name: "", gradeLabel: "", description: "", imageUrl: "", isActive: true, items: [] }}
      />
    </div>
  );
}
