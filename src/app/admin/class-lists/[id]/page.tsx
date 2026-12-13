import { asc, eq } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { saveClassList } from "@/app/actions/admin";
import { DeleteClassListButton } from "@/components/admin/admin-bits";
import { ClassListForm } from "@/components/admin/class-list-form";
import { db } from "@/db";
import { classListItems, classLists, products } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { getClassListGallery } from "@/lib/gallery";

export const metadata: Metadata = { title: "Edit class list" };

export default async function EditClassList({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireAdmin(`/admin/class-lists/${id}`);
  const lid = Number(id);
  if (!Number.isInteger(lid)) notFound();
  const [list] = await db.select().from(classLists).where(eq(classLists.id, lid));
  if (!list) notFound();
  const [items, all] = await Promise.all([
    db.select({ productId: classListItems.productId, quantity: classListItems.quantity }).from(classListItems).where(eq(classListItems.classListId, lid)).orderBy(asc(classListItems.position)),
    db
      .select({ id: products.id, name: products.name, brand: products.brand, price: products.price, stock: products.stock, imageUrl: products.imageUrl, category: products.category })
      .from(products)
      .orderBy(asc(products.brand)),
  ]);
  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-[2.4rem] leading-tight">Edit class list</h1>
        <div className="flex gap-2">
          <Link href={`/class-lists/${list.slug}`} className="btn btn-ghost btn-sm" target="_blank">View on storefront</Link>
          <DeleteClassListButton id={list.id} name={list.name} />
        </div>
      </div>
      <ClassListForm
        action={saveClassList.bind(null, list.id)}
        mode="edit"
        products={all}
        gallery={await getClassListGallery()}
        initial={{ name: list.name, gradeLabel: list.gradeLabel, description: list.description, imageUrl: list.imageUrl, isActive: list.isActive, items }}
      />
    </div>
  );
}
