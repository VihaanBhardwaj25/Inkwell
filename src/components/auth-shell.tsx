import type { ReactNode } from "react";
import { InkWellMark } from "./logo";
import { ProductImage } from "./product-image";

const PANEL = {
  login: { title: "Your cart follows you.", lead: "Start a school list on your phone. Finish it on your laptop." },
  signup: { title: "One account. Every term.", lead: "Your cart, order history, Buy Again and reviews, all in one place." },
};

const COLUMNS = [
  { offset: "translate-y-16", delay: "0s", items: ["/products/classmate-pulse-hardbound-journal-a5.webp", "/products/staedtler-triplus-fineliner-10.webp"] },
  { offset: "translate-y-0", delay: "-2.3s", items: ["/products/pilot-kakuno-fountain-pen-fine.webp", "/products/kokuyo-campus-notebook-b5-dotted.webp"] },
  { offset: "translate-y-28", delay: "-4.6s", items: ["/products/tombow-dual-brush-pens-pastel-10.webp", "/products/faber-castell-textliner-highlighters-5.webp"] },
];

export function AuthShell({ title, intro, children, mode = "login" }: { title: string; intro: string; children: ReactNode; mode?: "login" | "signup" }) {
  const panel = PANEL[mode];
  return (
    <div className="mx-auto grid w-full max-w-[1416px] gap-3 px-2 pt-2 sm:px-3 sm:pt-3 lg:min-h-[calc(100dvh-64px)] lg:grid-cols-2">
      <aside aria-hidden className="relative hidden flex-col overflow-hidden rounded-[36px] bg-tile lg:flex">
        <div className="relative z-10 px-12 pt-14 xl:px-16 xl:pt-16">
          <h2 className="t-display max-w-[12ch]">{panel.title}</h2>
          <p className="t-lead mt-4 max-w-[26rem]">{panel.lead}</p>
        </div>
        <div className="relative mt-auto grid min-h-[360px] grid-cols-3 gap-4 px-10 pt-10 xl:gap-5 xl:px-14">
          {COLUMNS.map((col) => (
            <div key={col.delay} className={`${col.offset} space-y-4 xl:space-y-5`}>
              {col.items.map((src) => (
                <div key={src} className="animate-float" style={{ animationDelay: col.delay }}>
                  <div className="relative aspect-square overflow-hidden rounded-[26px] bg-tile shadow-[0_24px_48px_-24px_rgb(0_0_0/0.28)] ring-1 ring-black/[0.04]">
                    <ProductImage src={src} alt="" sizes="(min-width: 1024px) 200px, 1px" />
                  </div>
                </div>
              ))}
            </div>
          ))}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-tile to-transparent" />
        </div>
      </aside>

      <div className="flex justify-center px-3 pb-6 pt-10 sm:pt-16 lg:items-center lg:py-16">
        <div className="w-full max-w-[400px] animate-fade-up">
          <div className="flex justify-center">
            <span className="grid h-14 w-14 place-items-center rounded-[18px] bg-ink text-white shadow-[0_10px_24px_-12px_rgb(0_0_0/0.5)]">
              <InkWellMark size={28} />
            </span>
          </div>
          <h1 className="t-headline mt-7 text-center">{title}</h1>
          <p className="mx-auto mt-3 max-w-[22rem] text-center text-[17px] leading-[1.47] text-ink-2">{intro}</p>
          <div className="mt-9">{children}</div>
        </div>
      </div>
    </div>
  );
}
