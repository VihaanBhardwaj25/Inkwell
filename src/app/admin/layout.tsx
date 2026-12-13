import { and, count, eq, lte } from "drizzle-orm";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AdminNav } from "@/components/admin/admin-nav";
import { db } from "@/db";
import { orders, products } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: { default: "Admin", template: "%s · InkWell Admin" }, robots: { index: false } };

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const admin = await requireAdmin("/admin");
  const [[low], [toPack]] = await Promise.all([
    db
      .select({ n: count() })
      .from(products)
      .where(and(eq(products.isActive, true), lte(products.stock, 10))),
    db.select({ n: count() }).from(orders).where(eq(orders.status, "placed")),
  ]);
  return (
    <div className="mx-auto w-full max-w-[1440px] lg:grid lg:grid-cols-[248px_minmax(0,1fr)] lg:gap-8 lg:px-6 xl:gap-10 xl:px-8">
      <AdminNav name={admin.name} email={admin.email} counts={{ lowStock: low?.n ?? 0, toPack: toPack?.n ?? 0 }} />
      <div className="min-w-0 px-5 pb-24 pt-6 sm:px-6 lg:px-0 lg:pb-16 lg:pt-9">{children}</div>
    </div>
  );
}
