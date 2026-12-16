import type { Metadata } from "next";
import { ClassListBrowser } from "@/components/class-list-browser";
import { Reveal } from "@/components/motion";
import { Container } from "@/components/section";
import { getClassListsWithItems } from "@/lib/queries";
import { isStream } from "@/lib/streams";

export const metadata: Metadata = { title: "Class lists" };

export default async function ClassListsPage({ searchParams }: { searchParams: Promise<{ stream?: string }> }) {
  const [lists, sp] = await Promise.all([getClassListsWithItems(), searchParams]);
  return (
    <>
    <header className="px-2 pt-3 sm:px-3">
      <div className="grain relative mx-auto max-w-[1440px] overflow-hidden rounded-[30px] bg-night text-canvas sm:rounded-[40px]">
        <div aria-hidden className="pointer-events-none absolute -left-[10%] top-[-50%] h-[160%] w-[50%] animate-glow rounded-full bg-[radial-gradient(closest-side,rgb(232_74_39/0.3),transparent)] blur-2xl" />
        <div aria-hidden className="pointer-events-none absolute -right-[5%] bottom-[-60%] h-[160%] w-[45%] animate-glow rounded-full bg-[radial-gradient(closest-side,rgb(78_107_75/0.45),transparent)] blur-2xl [animation-delay:-5s]" />
        <Reveal className="relative mx-auto max-w-[1240px] px-5 pb-14 pt-14 sm:px-6 sm:pb-20 sm:pt-20">
          <p className="font-mono text-[13px] text-canvas/55">{lists.length} kits for school and college</p>
          <h1 className="t-display mt-4 max-w-[14ch]">The whole class list, sorted.</h1>
          <p className="mt-5 max-w-[42rem] text-[18px] leading-[1.55] text-canvas/70 sm:text-[20px]">
            Ready-made kits for school and college, built from InkWell stock. College kits are matched to your stream. Preview every item, compare lists side by side, then add the whole list in one click.
          </p>
        </Reveal>
      </div>
    </header>
    <Container className="pt-14 sm:pt-20">
      <ClassListBrowser
        initialStream={isStream(sp.stream) ? sp.stream : "science"}
        lists={lists.map((l) => ({
          id: l.id,
          slug: l.slug,
          name: l.name,
          gradeLabel: l.gradeLabel,
          stream: l.stream,
          description: l.description,
          imageUrl: l.imageUrl,
          items: l.items.filter((i) => i.isActive).map((i) => ({ quantity: i.quantity, product: i.product })),
        }))}
      />
      <Reveal className="mt-16 border-t border-hair pt-6">
        <p className="max-w-[52rem] text-[12px] leading-[1.6] text-ink-3">
          Totals include 10% off any item in a list bought 10 or more at a time. Anything short on stock is skipped when you add a list, and we&apos;ll tell you exactly which items. Name labels can be added in your cart.
        </p>
      </Reveal>
    </Container>
    </>
  );
}
