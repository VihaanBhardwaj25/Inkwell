import { CheckCircle2, ChevronLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BuyAgainButton } from "@/components/order-bits";
import { Receipt } from "@/components/receipt";
import { requireUser } from "@/lib/auth";
import { getOrderForViewer } from "@/lib/orders";

export const metadata: Metadata = { title: "Order receipt" };

export default async function OrderPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ placed?: string }> }) {
  const { id } = await params;
  const { placed } = await searchParams;
  const user = await requireUser(`/orders/${id}`);
  // Ownership is enforced in the query itself: another user's order is indistinguishable from a missing one (404).
  const order = await getOrderForViewer(id, user);
  if (!order) notFound();

  return (
    <div className="mx-auto max-w-[48rem] px-5 pt-8">
      <Link href="/orders" className="inline-flex items-center gap-1 text-sm font-medium text-[color:var(--color-graphite)] hover:text-[color:var(--color-ink)]">
        <ChevronLeft size={16} /> All orders
      </Link>
      {placed && (
        <div className="mt-5 flex items-start gap-3 rounded-[18px] bg-[color:var(--color-viridian)]/10 p-5" role="status" data-testid="order-placed">
          <CheckCircle2 className="mt-0.5 shrink-0 text-[color:var(--color-viridian)]" />
          <div>
            <p className="font-display text-2xl">Thank you, your order is placed</p>
            <p className="mt-1 text-sm text-[color:var(--color-ink-soft)]">
              We&apos;ve reserved the stock and will pack it shortly. This was a test payment, so nothing was charged.
            </p>
          </div>
        </div>
      )}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[2.2rem] leading-tight">Receipt</h1>
        <BuyAgainButton orderId={order.id} />
      </div>
      <div className="mt-5">
        <Receipt order={order} />
      </div>
    </div>
  );
}
