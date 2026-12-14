import { asc, eq } from "drizzle-orm";
import { ArrowUpRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { saveClassList } from "@/app/actions/admin";
import { DeleteClassListButton } from "@/components/admin/admin-bits";
import { PageHeader, StatusDot } from "@/components/admin/admin-ui";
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
    db
      .select({ productId: classListItems.productId, quantity: classListItems.quantity })
      .from(classListItems)
      .where(eq(classListItems.classListId, lid))
      .orderBy(asc(classListItems.position)),
    db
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
      .orderBy(asc(products.brand)),
  ]);
  return (
    <div>
      <PageHeader
        title="Edit class list"
        back={{ href: "/admin/class-lists", label: "Class lists" }}
        description={
          <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="inline-flex items-center gap-1.5">
              <StatusDot tone={list.isActive ? "success" : "neutral"} />
              {list.isActive ? "Visible" : "Hidden"}
            </span>
            <span className="text-ink-3">·</span>
            <span>{list.gradeLabel}</span>
            <span className="text-ink-3">·</span>
            <span data-tabular>{items.length} products</span>
          </span>
        }
        actions={
          <>
            <Link href={`/class-lists/${list.slug}`} className="btn btn-secondary btn-sm" target="_blank">
              View on storefront <ArrowUpRight size={15} aria-hidden />
            </Link>
            <DeleteClassListButton id={list.id} name={list.name} />
          </>
        }
      />
      <ClassListForm
        action={saveClassList.bind(null, list.id)}
        mode="edit"
        products={all}
        gallery={await getClassListGallery()}
        initial={{ name: list.name, gradeLabel: list.gradeLabel, stream: list.stream, description: list.description, imageUrl: list.imageUrl, isActive: list.isActive, items }}
      />
    </div>
  );
}
