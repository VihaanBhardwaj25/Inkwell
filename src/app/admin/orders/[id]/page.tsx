import { eq } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { OrderStatusSelect } from "@/components/admin/admin-bits";
import { Receipt } from "@/components/receipt";
import { db } from "@/db";
import { users } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { getOrderForViewer } from "@/lib/orders";

export const metadata: Metadata = { title: "Order" };

export default async function AdminOrder({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const admin = await requireAdmin(`/admin/orders/${id}`);
  const order = await getOrderForViewer(id, admin, true);
  if (!order) notFound();
  const [customer] = await db.select({ name: users.name, email: users.email }).from(users).where(eq(users.id, order.userId));
  return (
    <div className="max-w-3xl">
      <Link href="/admin/orders" className="text-sm font-medium text-[color:var(--color-graphite)] hover:underline">← All orders</Link>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[2.2rem] leading-tight">{order.orderNumber}</h1>
          <p className="text-sm text-[color:var(--color-graphite)]">{customer?.name} · {customer?.email}</p>
        </div>
        <OrderStatusSelect orderId={order.id} status={order.status} />
      </div>
      <div className="mt-6">
        <Receipt order={order} linkProducts={false} />
      </div>
    </div>
  );
}
