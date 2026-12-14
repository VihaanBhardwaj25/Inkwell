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
    <Container className="pt-12 sm:pt-20">
      <Reveal as="header" className="mb-12 max-w-[44rem] sm:mb-16">
        <h1 className="t-headline">Class lists</h1>
        <p className="t-lead mt-3">
          Ready-made kits for school and college, built from InkWell stock. College kits are matched to your stream. Preview every item, compare lists side by side, then add the whole list in one click.
        </p>
      </Reveal>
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
  );
}
