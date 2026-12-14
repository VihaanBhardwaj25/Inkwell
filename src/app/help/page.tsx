import type { Metadata } from "next";
import { HelpCenter } from "@/components/help-center";
import { Reveal } from "@/components/motion";
import { Container } from "@/components/section";
import { ALL_FAQ, FAQ } from "@/lib/faq";

export const metadata: Metadata = {
  title: "Help centre",
  description: "Answers about InkWell delivery, prices and bulk savings, payments, class lists, the AI Kit Builder, name labels, your account and returns.",
};

// Search engines can show these answers directly (schema.org FAQPage). Content is our own static text.
const jsonLd = JSON.stringify({
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: ALL_FAQ.map((e) => ({ "@type": "Question", name: e.q, acceptedAnswer: { "@type": "Answer", text: e.a } })),
}).replace(/</g, "\\u003c");

export default function HelpPage() {
  return (
    <Container className="pt-12 sm:pt-20">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
      <Reveal as="header" className="max-w-[44rem]">
        <h1 className="t-display">Help centre</h1>
        <p className="t-lead mt-4">Answers to the questions shoppers ask most. Can&apos;t find yours? Ask the InkWell assistant.</p>
      </Reveal>
      <HelpCenter sections={FAQ} />
    </Container>
  );
}
