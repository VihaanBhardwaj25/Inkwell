import { ProductCardSkeleton } from "@/components/product-card";

export default function Loading() {
  return (
    <div className="mx-auto max-w-[76rem] px-5 pt-10">
      <div className="skeleton h-11 w-56" />
      <div className="skeleton mt-3 h-4 w-96 max-w-full" />
      <div className="mt-10 grid gap-8 lg:grid-cols-[15rem_1fr]">
        <div className="skeleton hidden h-96 lg:block" />
        <div className="grid grid-cols-2 gap-5 md:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <ProductCardSkeleton key={i} />
          ))}
        </div>
      </div>
    </div>
  );
}
