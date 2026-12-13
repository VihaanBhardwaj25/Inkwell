import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { formatINR } from "@/lib/money";
import { priceCart } from "@/lib/pricing";
import { getClassListsWithItems } from "@/lib/queries";

export const metadata: Metadata = { title: "Class lists" };

export default async function AdminClassLists() {
  await requireAdmin("/admin/class-lists");
  const lists = await getClassListsWithItems({ includeInactive: true });
  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-[2.4rem] leading-tight">Class lists</h1>
        <Link href="/admin/class-lists/new" className="btn btn-primary btn-sm" data-testid="admin-new-class-list">
          New class list
        </Link>
      </div>
      <ul className="mt-6 grid gap-4 md:grid-cols-2">
        {lists.map((l) => {
          const t = priceCart(l.items.map((i) => ({ unitPrice: i.product.price, quantity: i.quantity })));
          return (
            <li key={l.id} className="paper-card flex gap-4 p-4">
              <span className="relative h-24 w-24 shrink-0 overflow-hidden rounded-[12px] bg-[color:var(--color-linen)]">
                <Image src={l.imageUrl} alt="" fill sizes="96px" className="object-cover" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-[family-name:var(--font-hand)] text-[color:var(--color-cobalt)]">{l.gradeLabel}</p>
                <p className="font-display text-xl leading-tight">{l.name}</p>
                <p className="mt-1 text-sm text-[color:var(--color-graphite)]" data-tabular>
                  {l.items.length} products · {formatINR(t.merchandiseTotal)} · {l.isActive ? "Visible" : "Hidden"}
                </p>
                <Link href={`/admin/class-lists/${l.id}`} className="mt-2 inline-block text-sm font-semibold text-[color:var(--color-cobalt)] hover:underline">
                  Edit list
                </Link>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
