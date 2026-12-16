import type { ReactNode } from "react";
import { InkWellMark } from "./logo";
import { ProductImage } from "./product-image";

const PANEL = {
  login: { title: "Your cart follows you.", lead: "Start a school list on your phone. Finish it on your laptop." },
  signup: { title: "One account. Every term.", lead: "Your cart, order history, Buy Again and reviews, all in one place." },
};

const COLUMNS = [
  {
    offset: "translate-y-16",
    delay: "0s",
    items: ["/products/classmate-pulse-hardbound-journal-a5.webp", "/products/staedtler-triplus-fineliner-10.webp", "/products/camlin-oil-pastels-50.webp"],
  },
  {
    offset: "translate-y-0",
    delay: "-2.3s",
    items: ["/products/pilot-kakuno-fountain-pen-fine.webp", "/products/kokuyo-campus-notebook-b5-dotted.webp", "/products/faber-castell-grip-x5-pack-5.webp"],
  },
  {
    offset: "translate-y-28",
    delay: "-4.6s",
    items: ["/products/tombow-dual-brush-pens-pastel-10.webp", "/products/faber-castell-textliner-highlighters-5.webp", "/products/camlin-artist-watercolour-cakes-18.webp"],
  },
];

export function AuthShell({ title, intro, children, mode = "login" }: { title: string; intro: string; children: ReactNode; mode?: "login" | "signup" }) {
  const panel = PANEL[mode];
  return (
    <div className="mx-auto grid w-full max-w-[1440px] gap-3 px-2 pt-3 sm:px-3 lg:min-h-[calc(100dvh-var(--hdr,72px)-12px)] lg:grid-cols-[1.05fr_1fr]">
      {/* Ink showcase */}
      <aside aria-hidden className="grain relative hidden flex-col overflow-hidden rounded-[40px] bg-night text-canvas lg:flex">
        <div className="pointer-events-none absolute -left-[15%] top-[-20%] h-[70%] w-[70%] animate-glow rounded-full bg-[radial-gradient(closest-side,rgb(232_74_39/0.35),transparent)] blur-2xl" />
        <div className="pointer-events-none absolute -right-[10%] bottom-[-25%] h-[70%] w-[70%] animate-glow rounded-full bg-[radial-gradient(closest-side,rgb(43_89_255/0.25),transparent)] blur-2xl [animation-delay:-5s]" />
        <div className="relative z-10 px-12 pt-14 xl:px-16 xl:pt-16">
          <InkWellMark size={34} className="text-accent" />
          <h2 className="t-display mt-8 max-w-[11ch] text-canvas">{panel.title}</h2>
          <p className="mt-5 max-w-[26rem] text-[19px] leading-[1.5] text-canvas/65">{panel.lead}</p>
        </div>
        <div className="relative mt-12 min-h-[340px] flex-1">
          <div className="absolute inset-x-10 top-0 grid grid-cols-3 gap-4 xl:inset-x-14 xl:gap-5">
            {COLUMNS.map((col) => (
              <div key={col.delay} className={`${col.offset} space-y-4 xl:space-y-5`}>
                {col.items.map((src) => (
                  <div key={src} className="animate-float" style={{ animationDelay: col.delay }}>
                    <div className="relative aspect-square overflow-hidden rounded-[26px] bg-canvas/[0.06] shadow-[0_30px_60px_-30px_rgb(0_0_0/0.7)] ring-1 ring-inset ring-canvas/10">
                      <ProductImage src={src} alt="" sizes="(min-width: 1024px) 200px, 1px" />
                    </div>
                  </div>
                ))}
              </div>
            ))}
          </div>
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-36 bg-gradient-to-t from-night to-transparent" />
        </div>
      </aside>

      {/* Form */}
      <div className="flex justify-center rounded-[40px] px-3 pb-8 pt-10 sm:pt-14 lg:items-center lg:bg-tile lg:py-12">
        <div className="w-full max-w-[420px] animate-fade-up">
          <div className="rounded-[30px] bg-paper p-6 shadow-[var(--shadow-lift)] sm:p-9">
            <span className="grid h-12 w-12 place-items-center rounded-[16px] bg-night text-accent">
              <InkWellMark size={24} />
            </span>
            <h1 className="t-headline mt-6">{title}</h1>
            <p className="mt-3 text-[16.5px] leading-[1.5] text-ink-2">{intro}</p>
            <div className="mt-8">{children}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
