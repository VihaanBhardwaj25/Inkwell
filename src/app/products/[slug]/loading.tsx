export default function Loading() {
  return (
    <div className="mx-auto w-full max-w-[1240px] px-5 sm:px-6" aria-busy="true" aria-label="Loading product">
      <div className="skeleton mt-5 h-4 w-40 sm:mt-7" />
      <div className="mt-4 grid gap-7 sm:mt-6 lg:grid-cols-[minmax(0,1.12fr)_minmax(0,0.88fr)] lg:gap-16">
        <div className="skeleton aspect-square !rounded-[28px]" />
        <div className="lg:pt-6">
          <div className="skeleton h-4 w-32" />
          <div className="skeleton mt-3 h-10 w-11/12" />
          <div className="skeleton mt-2 h-10 w-3/5" />
          <div className="skeleton mt-4 h-4 w-52" />
          <div className="skeleton mt-7 h-8 w-28" />
          <div className="skeleton mt-8 h-[156px] w-full !rounded-[20px]" />
          <div className="mt-6 flex items-center justify-between">
            <div className="space-y-2">
              <div className="skeleton h-4 w-20" />
              <div className="skeleton h-3 w-16" />
            </div>
            <div className="skeleton h-12 w-36 !rounded-full" />
          </div>
          <div className="skeleton mt-5 h-14 w-full !rounded-full" />
          <div className="mt-8 space-y-5">
            {[0, 1, 2].map((i) => (
              <div key={i} className="flex gap-4">
                <div className="skeleton h-5 w-5 !rounded-full" />
                <div className="flex-1 space-y-2">
                  <div className="skeleton h-4 w-1/2" />
                  <div className="skeleton h-3 w-3/4" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
