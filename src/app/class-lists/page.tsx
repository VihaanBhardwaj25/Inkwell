import type { Metadata } from "next";
import { ClassListBrowser } from "@/components/class-list-browser";
import { getClassListsWithItems } from "@/lib/queries";

export const metadata: Metadata = { title: "Class lists" };

export default async function ClassListsPage() {
  const lists = await getClassListsWithItems();
  return (
    <div className="mx-auto max-w-[76rem] px-5 pt-10">
      <header className="mb-8 max-w-2xl">
        <h1 className="text-[2.6rem] leading-tight">Class lists</h1>
        <p className="mt-2 text-[color:var(--color-graphite)]">
          Curated school and college kits made from InkWell stock. Preview every item, compare lists side by side, then add the whole list to your cart in one click.
        </p>
      </header>
      <ClassListBrowser
        lists={lists.map((l) => ({
          id: l.id,
          slug: l.slug,
          name: l.name,
          gradeLabel: l.gradeLabel,
          description: l.description,
          imageUrl: l.imageUrl,
          items: l.items.filter((i) => i.isActive).map((i) => ({ quantity: i.quantity, product: i.product })),
        }))}
      />
    </div>
  );
}
