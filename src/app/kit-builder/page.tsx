import { PackageCheck, ScanSearch, Wallet } from "lucide-react";
import type { Metadata } from "next";
import { AiAurora } from "@/components/kit-ai-mark";
import { KitBuilder } from "@/components/kit-builder";
import { Container } from "@/components/section";

export const metadata: Metadata = { title: "AI Kit Builder" };

const POINTS = [
  { icon: PackageCheck, title: "Only what's in stock.", body: "Every suggestion is on our shelves today, at today's price." },
  { icon: Wallet, title: "Built around your budget.", body: "Name an amount and the kit stays under it. No budget? We keep it sensible." },
  { icon: ScanSearch, title: "Honest about how it was made.", body: "If our AI is offline, the builder matches by keywords and tells you so." },
];

export default async function KitBuilderPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  return (
    <div className="pb-16 sm:pb-24">
      <section className="px-2 pt-2 sm:px-3 sm:pt-3">
        <div className="relative mx-auto max-w-[1416px] overflow-clip rounded-[28px] bg-night sm:rounded-[36px]">
          {/* Ambient aurora */}
          <div aria-hidden className="pointer-events-none absolute inset-0">
            <AiAurora className="left-1/2 top-[-260px] h-[440px] w-[min(1100px,150%)] -translate-x-1/2" intensity={0.8} />
            <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-night to-transparent" />
          </div>
          <div className="relative mx-auto max-w-[840px] px-5 pb-12 pt-14 sm:px-8 sm:pb-20 sm:pt-24">
            <KitBuilder variant="page" initial={q?.slice(0, 300) ?? ""} />
          </div>
        </div>
      </section>

      <Container className="mt-16 sm:mt-24">
        <ul className="grid gap-10 sm:grid-cols-3 sm:gap-8">
          {POINTS.map((p) => (
            <li key={p.title}>
              <span className="grid h-12 w-12 place-items-center rounded-full bg-tile text-ink">
                <p.icon size={22} strokeWidth={1.8} aria-hidden />
              </span>
              <h2 className="mt-5 text-[21px] font-semibold leading-tight tracking-[-0.02em]">{p.title}</h2>
              <p className="mt-2 text-ink-2">{p.body}</p>
            </li>
          ))}
        </ul>
      </Container>
    </div>
  );
}
