import Image from "next/image";
import type { ReactNode } from "react";

export function AuthShell({ title, intro, children }: { title: string; intro: string; children: ReactNode }) {
  return (
    <div className="mx-auto grid max-w-[64rem] gap-8 px-5 pt-10 lg:grid-cols-[1fr_0.85fr] lg:items-stretch">
      <div className="paper-card p-6 sm:p-9">
        <h1 className="text-[2.2rem] leading-tight">{title}</h1>
        <p className="mb-7 mt-2 text-[color:var(--color-graphite)]">{intro}</p>
        {children}
      </div>
      <aside className="ruled relative hidden overflow-hidden rounded-[18px] shadow-[var(--shadow-paper)] [--margin-x:3rem] [--rule-gap:2.2rem] lg:block">
        <div className="absolute inset-0 pl-[4rem] pr-8 pt-[2.2rem]">
          <p className="font-[family-name:var(--font-hand)] text-[1.35rem] leading-[2.2rem] text-[color:var(--color-cobalt)]">
            Your cart is saved to your account,
            <br />
            so the school list you start on your phone
            <br />
            is waiting on your laptop.
          </p>
        </div>
        <div className="absolute bottom-6 right-6 h-52 w-52 rotate-[4deg] rounded-[6px] bg-white p-2 pb-6 shadow-[var(--shadow-lift)]">
          <div className="relative h-full w-full overflow-hidden rounded-[3px]">
            <Image src="/products/classmate-pulse-hardbound-journal-a5.webp" alt="" fill sizes="208px" className="object-cover" />
          </div>
        </div>
      </aside>
    </div>
  );
}
