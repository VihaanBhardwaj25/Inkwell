import { Search } from "lucide-react";
import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[70dvh] max-w-[680px] flex-col items-center justify-center px-5 py-20 text-center sm:py-28" data-testid="not-found">
      <p className="select-none bg-gradient-to-b from-ink via-ink/80 to-ink/15 bg-clip-text text-[clamp(112px,22vw,200px)] font-bold leading-[0.9] tracking-[-0.065em] text-transparent animate-fade-up">
        <span className="sr-only">Error </span>404
      </p>
      <h1 className="t-headline mt-6 animate-fade-up" style={{ animationDelay: "80ms" }}>We can&apos;t find that page.</h1>
      <p className="t-lead mt-3 max-w-[32rem] animate-fade-up" style={{ animationDelay: "140ms" }}>
        It may have moved, or the link might be mistyped. Orders are only visible to the account that placed them.
      </p>
      <form action="/shop" role="search" className="relative mt-9 w-full max-w-[420px] animate-fade-up" style={{ animationDelay: "200ms" }}>
        <label htmlFor="not-found-search" className="sr-only">
          Search InkWell
        </label>
        <Search size={18} strokeWidth={2} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink-3" aria-hidden />
        <input
          id="not-found-search"
          name="q"
          type="search"
          placeholder="Search InkWell"
          className="h-12 w-full rounded-full bg-tile pl-11 pr-5 text-[17px] text-ink outline-none transition-[background-color,box-shadow] duration-200 placeholder:text-ink-3 focus:bg-white focus:shadow-[0_0_0_1px_var(--color-accent),0_0_0_5px_rgb(0_113_227/0.16)]"
        />
      </form>
      <div className="mt-5 flex w-full flex-col justify-center gap-3 animate-fade-up sm:w-auto sm:flex-row" style={{ animationDelay: "260ms" }}>
        <Link href="/shop" className="btn btn-primary min-h-11">
          Browse the shop
        </Link>
        <Link href="/orders" className="btn btn-secondary min-h-11">
          My orders
        </Link>
      </div>
    </div>
  );
}
