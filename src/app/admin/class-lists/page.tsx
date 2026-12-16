import { ClipboardList, Plus } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { EmptyState, PageHeader, StatusDot } from "@/components/admin/admin-ui";
import { ProductImage } from "@/components/product-image";
import { requireAdmin } from "@/lib/auth";
import { formatINR } from "@/lib/money";
import { priceCart } from "@/lib/pricing";
import { getClassListsWithItems } from "@/lib/queries";

export const metadata: Metadata = { title: "Class lists" };

export default async function AdminClassLists() {
  await requireAdmin("/admin/class-lists");
  const lists = await getClassListsWithItems({ includeInactive: true });
  const visible = lists.filter((l) => l.isActive).length;
  return (
    <div>
      <PageHeader
        title="Class lists"
        description={
          <span data-tabular>
            {lists.length} {lists.length === 1 ? "list" : "lists"} · {visible} visible in the shop
          </span>
        }
        actions={
          <Link href="/admin/class-lists/new" className="btn btn-primary btn-sm" data-testid="admin-new-class-list">
            <Plus size={16} strokeWidth={2.2} aria-hidden /> New class list
          </Link>
        }
      />
      {lists.length === 0 ? (
        <div className="rounded-[20px] bg-paper ring-1 ring-black/[0.08]">
          <EmptyState icon={<ClipboardList size={22} />} title="No class lists yet">
            Bundle the supplies a class needs so parents can buy them in one tap.
          </EmptyState>
        </div>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {lists.map((l) => {
            const t = priceCart(l.items.map((i) => ({ unitPrice: i.product.price, quantity: i.quantity })));
            const pieces = l.items.reduce((n, i) => n + i.quantity, 0);
            return (
              <li key={l.id}>
                <Link
                  href={`/admin/class-lists/${l.id}`}
                  aria-label={`Edit ${l.name}`}
                  className="group flex h-full flex-col overflow-hidden rounded-[24px] bg-paper ring-1 ring-black/[0.08] transition duration-300 hover:shadow-card hover:ring-black/[0.1]"
                >
                  <div className="relative aspect-[16/9] overflow-hidden bg-tile">
                    <Image
                      src={l.imageUrl}
                      alt=""
                      fill
                      sizes="(min-width: 1280px) 340px, (min-width: 640px) 45vw, 100vw"
                      className={`object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04] ${l.isActive ? "" : "opacity-60 grayscale-[0.4]"}`}
                    />
                    <span className="absolute left-4 top-4 rounded-full bg-paper/80 px-2.5 py-[3px] text-[12px] font-semibold text-ink backdrop-blur-xl">
                      {l.gradeLabel}
                    </span>
                    <span className="absolute right-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-paper/80 px-2.5 py-[3px] text-[12px] font-medium text-ink backdrop-blur-xl">
                      <StatusDot tone={l.isActive ? "success" : "neutral"} />
                      {l.isActive ? "Visible" : "Hidden"}
                    </span>
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <h2 className="text-[19px] font-semibold leading-snug tracking-[-0.02em]">{l.name}</h2>
                    <p className="mt-1 line-clamp-2 text-[14px] leading-snug text-ink-2">{l.description}</p>
                    <div className="mt-auto flex items-end justify-between gap-3 pt-5" data-tabular>
                      <div>
                        <p className="text-[21px] font-semibold leading-none tracking-[-0.02em]">{formatINR(t.merchandiseTotal)}</p>
                        <p className="mt-1.5 text-[13px] text-ink-2">
                          {l.items.length} products · {pieces} pieces
                        </p>
                      </div>
                      <div className="flex -space-x-2.5" aria-hidden>
                        {l.items.slice(0, 4).map((i) => (
                          <span key={i.product.id} className="relative h-9 w-9 overflow-hidden rounded-full bg-tile ring-2 ring-white">
                            <ProductImage src={i.product.imageUrl} alt="" sizes="36px" />
                          </span>
                        ))}
                        {l.items.length > 4 && (
                          <span className="relative grid h-9 w-9 place-items-center rounded-full bg-tile text-[11px] font-semibold text-ink-2 ring-2 ring-white">
                            +{l.items.length - 4}
                          </span>
                        )}
                      </div>
                    </div>
                    <span className="link link-chevron mt-4 border-t border-hair pt-3.5 text-[14px]">Edit list</span>
                  </div>
                </Link>
              </li>
            );
          })}
          <li>
            <Link
              href="/admin/class-lists/new"
              className="flex h-full min-h-[200px] flex-col items-center justify-center rounded-[24px] border border-dashed border-black/[0.14] p-6 text-center text-ink-2 transition hover:border-accent/50 hover:bg-accent/[0.03] hover:text-accent-deep"
            >
              <span className="grid h-11 w-11 place-items-center rounded-full bg-tile transition group-hover:bg-paper">
                <Plus size={20} aria-hidden />
              </span>
              <span className="mt-3 text-[15px] font-medium">Create a class list</span>
              <span className="mt-1 text-[13px] text-ink-3">Bundle a class’s supplies into one tap</span>
            </Link>
          </li>
        </ul>
      )}
    </div>
  );
}
