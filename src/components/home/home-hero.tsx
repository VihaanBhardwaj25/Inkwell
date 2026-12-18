"use client";

import { ArrowRight, Sparkles } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { InkWellMark } from "../logo";
import { useKitModal } from "../providers";

const EASE = [0.22, 1, 0.36, 1] as const;

const WORDS = ["ink.", "graphite.", "gouache.", "a sketchbook.", "watercolour."];

/** Type-only editorial hero: the headline is the picture, on a band of fountain-pen ink. */
export function HomeHero() {
  const ref = useRef<HTMLElement>(null);
  const { openKitBuilder } = useKitModal();
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const copyY = useTransform(scrollYProgress, [0, 1], [0, 90]);
  const glowY = useTransform(scrollYProgress, [0, 1], [0, -120]);

  const [w, setW] = useState(0);
  useEffect(() => {
    if (reduce) return;
    const id = setInterval(() => setW((x) => (x + 1) % WORDS.length), 2400);
    return () => clearInterval(id);
  }, [reduce]);

  return (
    <section ref={ref} className="relative -mt-[72px] px-2 pt-2 sm:px-3 sm:pt-3" aria-labelledby="hero-title">
      <div className="grain relative isolate overflow-hidden rounded-[32px] bg-night text-canvas sm:rounded-[44px]">
        {/* layered pigment glows */}
        <motion.div aria-hidden style={reduce ? undefined : { y: glowY }} className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute -left-[10%] top-[-25%] h-[80%] w-[55%] animate-glow rounded-full bg-[radial-gradient(closest-side,rgb(232_74_39/0.38),transparent)] blur-2xl" />
          <div className="absolute bottom-[-30%] right-[-8%] h-[90%] w-[60%] animate-glow rounded-full bg-[radial-gradient(closest-side,rgb(43_89_255/0.26),transparent)] blur-2xl [animation-delay:-4s]" />
          <div className="absolute bottom-[0%] left-[35%] h-[45%] w-[30%] animate-glow rounded-full bg-[radial-gradient(closest-side,rgb(185_134_42/0.22),transparent)] blur-2xl [animation-delay:-7s]" />
        </motion.div>

        <motion.div
          style={reduce ? undefined : { y: copyY }}
          className="relative mx-auto flex max-w-[1320px] flex-col justify-end px-6 pb-12 pt-[128px] sm:px-10 sm:pb-16 lg:min-h-[min(820px,100svh)] lg:px-14 lg:pb-20"
        >
          <motion.p
            className="inline-flex w-fit items-center gap-2 rounded-full bg-canvas/[0.08] py-1.5 pl-1.5 pr-3.5 text-[13px] font-medium text-canvas/80 ring-1 ring-inset ring-canvas/10"
            initial={reduce ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: EASE }}
          >
            <span className="grid h-6 w-6 place-items-center rounded-full bg-accent text-accent-ink">
              <InkWellMark size={13} />
            </span>
            From our store in Pune to every pin code in India
          </motion.p>

          <h1 id="hero-title" className="mt-7 font-display text-[clamp(56px,11vw,184px)] font-[520] leading-[1] tracking-[-0.045em] text-canvas [font-variation-settings:'opsz'_144,'SOFT'_50,'WONK'_1]">
            {["Every great idea", "starts in"].map((line, i) => (
              <span key={line} className="-mb-[0.14em] block pb-[0.14em] [clip-path:inset(-0.2em_-0.5em_0_-0.5em)]">
                <motion.span
                  className="block"
                  initial={reduce ? false : { y: "105%" }}
                  animate={{ y: 0 }}
                  transition={{ duration: 1.05, ease: EASE, delay: 0.1 + i * 0.09 }}
                >
                  {line}
                </motion.span>
              </span>
            ))}
            <span className="relative mt-[0.02em] block h-[1.28em] [clip-path:inset(0_-0.6em)]">
              <span className="sr-only">ink.</span>
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={WORDS[w]}
                  aria-hidden
                  className="absolute left-0 top-[0.06em] block whitespace-nowrap pr-[0.12em] leading-[1.05] text-accent [font-style:italic]"
                  initial={reduce ? false : { y: "150%", opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: "-150%", opacity: 0 }}
                  transition={{ duration: 0.45, ease: EASE }}
                >
                  {WORDS[w]}
                </motion.span>
              </AnimatePresence>
            </span>
          </h1>

          <motion.div
            className="mt-10 grid gap-8 border-t border-night-line pt-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end lg:gap-16"
            initial={reduce ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, ease: EASE, delay: 0.4 }}
          >
            <p className="max-w-[36rem] text-[18px] leading-[1.55] text-canvas/70 sm:text-[20px]">
              Pens, paper and paints from Camlin, Faber-Castell, Classmate, Pilot and Kokuyo. Whole class lists in one tap, and 10% off any line of 10 or more.
            </p>
            <div className="flex flex-col gap-5 lg:items-end">
              <div className="flex flex-wrap items-center gap-3">
                <Link href="/shop" className="btn btn-primary btn-lg group min-w-[170px]" data-magnetic>
                  Shop the store
                  <ArrowRight size={18} className="transition-transform duration-300 group-hover:translate-x-1" />
                </Link>
                <Link href="/class-lists" className="btn btn-ghost btn-lg text-canvas !shadow-[inset_0_0_0_1.5px_rgb(244_239_230/0.3)] hover:!shadow-[inset_0_0_0_1.5px_rgb(244_239_230/0.9)]" data-magnetic>
                  Find your class list
                </Link>
              </div>
              <button
                type="button"
                onClick={() => openKitBuilder()}
                className="group inline-flex w-fit items-center gap-2 text-[15px] font-semibold text-cobalt-soft"
                data-testid="hero-kit-prompt"
              >
                <Sparkles size={16} />
                Or describe what you need and let AI build the kit
                <ArrowRight size={15} className="transition-transform group-hover:translate-x-0.5" />
              </button>
            </div>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
