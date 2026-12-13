import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AdminNav } from "@/components/admin/admin-nav";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: { default: "Admin", template: "%s · InkWell Admin" }, robots: { index: false } };

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const admin = await requireAdmin("/admin");
  return (
    <div className="mx-auto grid max-w-[80rem] gap-6 px-5 pt-8 lg:grid-cols-[14rem_1fr]">
      <AdminNav name={admin.name} />
      <div className="min-w-0">{children}</div>
    </div>
  );
}
