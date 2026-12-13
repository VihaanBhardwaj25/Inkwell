"use client";

import { Search } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";

export function AdminProductSearch({ initial, lowOnly }: { initial: string; lowOnly: boolean }) {
  const router = useRouter();
  const pathname = usePathname();
  const [q, setQ] = useState(initial);
  const [, start] = useTransition();
  useEffect(() => {
    const t = setTimeout(() => {
      const p = new URLSearchParams();
      if (q.trim()) p.set("q", q.trim());
      if (lowOnly) p.set("filter", "low");
      start(() => router.replace(`${pathname}${p.toString() ? `?${p}` : ""}`));
    }, 200);
    return () => clearTimeout(t);
  }, [q, lowOnly, pathname, router]);
  return (
    <div className="mt-5 flex flex-wrap items-center gap-3">
      <label className="relative flex-1 basis-64">
        <span className="sr-only">Filter products</span>
        <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[color:var(--color-graphite)]" />
        <input className="field pl-10" placeholder="Filter by name, brand or category" value={q} onChange={(e) => setQ(e.target.value)} />
      </label>
      <button
        type="button"
        className="chip"
        data-active={lowOnly}
        onClick={() => {
          const p = new URLSearchParams();
          if (q.trim()) p.set("q", q.trim());
          if (!lowOnly) p.set("filter", "low");
          router.replace(`${pathname}${p.toString() ? `?${p}` : ""}`);
        }}
      >
        Low stock only
      </button>
    </div>
  );
}
