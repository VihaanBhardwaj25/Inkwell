export default function Loading() {
  return (
    <div className="mx-auto max-w-[76rem] px-5 pt-8">
      <div className="skeleton h-4 w-48" />
      <div className="mt-6 grid gap-8 lg:grid-cols-2 lg:gap-14">
        <div className="skeleton aspect-square !rounded-[18px]" />
        <div className="space-y-4">
          <div className="skeleton h-4 w-32" />
          <div className="skeleton h-12 w-4/5" />
          <div className="skeleton h-4 w-56" />
          <div className="skeleton h-10 w-40" />
          <div className="skeleton h-24 w-full" />
          <div className="skeleton h-12 w-full" />
        </div>
      </div>
    </div>
  );
}
