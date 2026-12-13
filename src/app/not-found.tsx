import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-5 py-24 text-center" data-testid="not-found">
      <p className="font-[family-name:var(--font-hand)] text-xl text-[color:var(--color-cobalt)]">Error 404</p>
      <h1 className="mt-1 text-4xl">We couldn&apos;t find that page</h1>
      <p className="mt-3 text-[color:var(--color-graphite)]">
        It may have moved, or the link might be mistyped. Orders are only visible to the account that placed them.
      </p>
      <div className="mt-7 flex justify-center gap-2">
        <Link href="/shop" className="btn btn-ink">
          Browse the shop
        </Link>
        <Link href="/orders" className="btn btn-ghost">
          My orders
        </Link>
      </div>
    </div>
  );
}
