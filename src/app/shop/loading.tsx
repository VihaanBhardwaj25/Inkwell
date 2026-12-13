import { ProductCardSkeleton } from "@/components/product-card";

export default function Loading() {
  return (
    <div className="pb-4" aria-busy="true" aria-label="Loading products">
      <div className="mx-auto w-full max-w-[1240px] px-5 pt-10 sm:px-6 sm:pt-14 lg:pt-16">
        <div className="skeleton h-10 w-48 sm:h-12" />
        <div className="skeleton mt-4 h-5 w-[min(560px,100%)]" />
        <div className="skeleton mt-2 h-5 w-64 max-w-full sm:hidden" />
      </div>

      <div className="mx-auto w-full max-w-[1240px] px-5 pt-6 sm:px-6 sm:pt-8">
        <div className="grid grid-cols-[minmax(0,1fr)_auto_auto] gap-2 py-3 md:flex md:items-center md:gap-3">
          <div className="skeleton h-11 !rounded-full md:w-[260px] lg:w-[300px]" />
          <div className="skeleton col-span-3 row-start-2 h-11 !rounded-full md:col-auto md:row-auto md:w-[380px]" />
          <div className="skeleton h-11 w-11 !rounded-full md:ml-auto lg:w-40" />
          <div className="skeleton h-11 w-11 !rounded-full md:w-28 lg:hidden" />
        </div>
      </div>

      <div className="mx-auto w-full max-w-[1240px] px-5 sm:px-6">
        <div className="pt-5 sm:pt-7 lg:grid lg:grid-cols-[216px_minmax(0,1fr)] lg:gap-12">
          <div className="hidden space-y-3 lg:block">
            <div className="skeleton h-4 w-16" />
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="flex items-center gap-3">
                <div className="skeleton h-5 w-5 !rounded-[6px]" />
                <div className="skeleton h-4" style={{ width: `${50 + ((i * 37) % 40)}%` }} />
              </div>
            ))}
          </div>
          <div>
            <div className="skeleton h-4 w-28" />
            <div className="mt-6 grid grid-cols-2 gap-x-3 gap-y-9 sm:gap-x-5 sm:gap-y-12 md:grid-cols-3">
              {Array.from({ length: 9 }).map((_, i) => (
                <ProductCardSkeleton key={i} />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
