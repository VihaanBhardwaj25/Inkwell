import { ChevronLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BuyAgainButton } from "@/components/order-bits";
import { OrderPlacedBanner } from "@/components/order-placed";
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
    <div className="mx-auto w-full max-w-[920px] px-5 pb-24 pt-6 sm:px-6 sm:pb-32 sm:pt-10">
      <Link href="/orders" className="link -ml-1 inline-flex min-h-[44px] items-center gap-0.5 px-1 text-[15px]">
        <ChevronLeft size={17} strokeWidth={2.2} aria-hidden /> All orders
      </Link>

      {placed && (
        <div className="mt-4">
          <OrderPlacedBanner orderNumber={order.orderNumber} />
        </div>
      )}

      <div className="mt-8 flex flex-wrap items-end justify-between gap-x-6 gap-y-4 sm:mt-10">
        <div>
          <h1 className="t-headline">Receipt</h1>
          <p className="mt-2 text-[17px] text-ink-2">
            {order.orderNumber} · {order.createdAt.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}
          </p>
        </div>
        <BuyAgainButton orderId={order.id} />
      </div>

      <div className="mt-7">
        <Receipt order={order} />
      </div>
    </div>
  );
}
