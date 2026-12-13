import type { Metadata } from "next";
import { KitBuilder } from "@/components/kit-builder";

export const metadata: Metadata = { title: "AI Kit Builder" };

export default async function KitBuilderPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  return (
    <div className="mx-auto max-w-3xl px-5 pt-10">
      <div className="paper-card p-5 sm:p-8">
        <KitBuilder variant="page" initial={q?.slice(0, 300) ?? ""} />
      </div>
    </div>
  );
}
