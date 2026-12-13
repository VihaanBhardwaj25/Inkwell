import { ShieldAlert } from "lucide-react";
import Link from "next/link";

export default function Forbidden() {
  return <ForbiddenView />;
}

export function ForbiddenView() {
  return (
    <div className="mx-auto max-w-xl px-5 py-24 text-center" data-testid="forbidden">
      <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-[color:var(--color-terracotta)]/12 text-[color:var(--color-terracotta)]">
        <ShieldAlert size={28} />
      </div>
      <p className="mt-6 font-[family-name:var(--font-hand)] text-xl text-[color:var(--color-terracotta)]">Error 403</p>
      <h1 className="mt-1 text-4xl">This area is for InkWell admins</h1>
      <p className="mt-3 text-[color:var(--color-graphite)]">
        Your account doesn&apos;t have permission to open the admin dashboard. If you manage the store, log in with an admin account.
      </p>
      <div className="mt-7 flex justify-center gap-2">
        <Link href="/" className="btn btn-ghost">
          Back to the shop
        </Link>
        <Link href="/login?redirect=/admin" className="btn btn-ink">
          Switch account
        </Link>
      </div>
    </div>
  );
}
