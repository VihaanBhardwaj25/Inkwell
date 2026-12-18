"use client";

import clsx from "clsx";
import { AnimatePresence, motion, useReducedMotion, useScroll, useTransform, type MotionValue } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useKitModal } from "../providers";

type Piece = {
  src: string;
  alt: string;
  left: string;
  top: string;
  width: string;
  depth: number;
  rotate: number;
  z: number;
  /** Phone placement; omit to hide the piece on small screens. */
  m?: { left: string; top: string; width: string };
};

const EASE = [0.22, 1, 0.36, 1] as const;

function Floating({ p, i, progress }: { p: Piece; i: number; progress: MotionValue<number> }) {
  const reduce = useReducedMotion();
  const y = useTransform(progress, [0, 1], [0, -p.depth * 160]);
  return (
    <motion.div
      className={clsx(
        "absolute left-[var(--ml)] top-[var(--mt)] w-[var(--mw)] md:left-[var(--l)] md:top-[var(--t)] md:w-[var(--w)]",
        !p.m && "hidden md:block",
      )}
      style={
        {
          "--l": p.left,
          "--t": p.top,
          "--w": p.width,
          "--ml": p.m?.left ?? p.left,
          "--mt": p.m?.top ?? p.top,
          "--mw": p.m?.width ?? p.width,
          zIndex: p.z,
          y: reduce ? 0 : y,
        } as React.CSSProperties & Record<string, unknown>
      }
      initial={reduce ? false : { opacity: 0, y: 60, scale: 0.94 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 1.2, ease: EASE, delay: 0.25 + i * 0.09 }}
    >
      <div className="animate-float" style={{ animationDelay: `${i * -1.3}s`, animationDuration: `${6 + i}s` }}>
        <div className="relative aspect-square" style={{ transform: `rotate(${p.rotate}deg)` }}>
          <Image src={p.src} alt={p.alt} fill priority={i < 3} sizes="(min-width: 768px) 40vw, 90vw" className="object-contain" />
        </div>
      </div>
    </motion.div>
  );
}

/**
 * Watercolour ink blooms behind the hero. Each is a pre-rendered transparent WebP (scripts/blooms.mjs),
 * multiplied over white so overlapping pigments mix like wet paint. Only `transform` animates.
 */
const BLOOMS = [
  { src: "/hero/bloom-ink.webp", cls: "left-[-34%] top-[2%] w-[96%] md:left-[-9%] md:top-[4%] md:w-[44%]", anim: "animate-bloom-a", opacity: "opacity-[0.5] md:opacity-[0.55]" },
  { src: "/hero/bloom-rose.webp", cls: "right-[-44%] top-[50%] w-[96%] md:right-[-8%] md:top-[30%] md:w-[40%]", anim: "animate-bloom-b", opacity: "opacity-[0.45] md:opacity-[0.5]" },
  { src: "/hero/bloom-saffron.webp", cls: "left-[-6%] top-[72%] w-[84%] md:left-[30%] md:top-[56%] md:w-[42%]", anim: "animate-bloom-b", opacity: "opacity-[0.55] md:opacity-[0.6]" },
  { src: "/hero/bloom-leaf.webp", cls: "hidden md:block md:right-[5%] md:top-[-2%] md:w-[21%]", anim: "animate-bloom-a", opacity: "md:opacity-[0.42]" },
];

function InkBlooms() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      {BLOOMS.map((b, i) => (
        <div key={b.src} className={clsx("absolute aspect-square mix-blend-multiply will-change-transform", b.cls, b.anim, b.opacity)} style={{ animationDelay: `${i * -7}s` }}>
          <Image src={b.src} alt="" fill sizes="(min-width: 768px) 45vw, 95vw" priority={i < 2} className="object-contain" />
        </div>
      ))}
    </div>
  );
}

const WORDS = ["ink.", "graphite.", "gouache.", "a sketchbook.", "watercolour."];

/**
 * The last word of the headline cycles through materials. One word is on screen at a time
 * (the old one leaves before the next arrives), inside a clip box tall enough for descenders,
 * so no neighbouring word ever peeks out. Reduced motion shows "ink." and stays put.
 */
function RotatingWord() {
  const reduce = useReducedMotion();
  const [i, setI] = useState(0);
  useEffect(() => {
    if (reduce) return;
    const id = setInterval(() => setI((x) => (x + 1) % WORDS.length), 2600);
    return () => clearInterval(id);
  }, [reduce]);
  return (
    <span className="relative mt-[0.04em] block h-[1.28em] [clip-path:inset(0_-0.6em)]">
      <span className="sr-only">{WORDS[0]}</span>
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={WORDS[i]}
          aria-hidden
          className="absolute inset-x-0 top-[0.06em] block whitespace-nowrap px-[0.08em] italic leading-[1.05] text-accent"
          initial={{ y: "110%", opacity: 0 }}
          animate={{ y: "0%", opacity: 1 }}
          exit={{ y: "-110%", opacity: 0 }}
          transition={{ duration: 0.45, ease: EASE }}
        >
          {WORDS[i]}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

export function HomeHero({ pieces }: { pieces: Piece[] }) {
  const ref = useRef<HTMLElement>(null);
  const { openKitBuilder } = useKitModal();
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const textY = useTransform(scrollYProgress, [0, 1], [0, 120]);
  const textOpacity = useTransform(scrollYProgress, [0, 0.55], [1, 0]);

  return (
    <section ref={ref} className="relative isolate overflow-hidden bg-white pb-8 pt-14 sm:pt-20" aria-labelledby="hero-title">
      <InkBlooms />
      <motion.div style={reduce ? undefined : { y: textY, opacity: textOpacity }} className="relative z-10 mx-auto max-w-[980px] px-6 text-center">
        <motion.p
          className="text-[17px] font-semibold tracking-[-0.01em] text-rose-deep sm:text-[19px]"
          initial={reduce ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: EASE }}
        >
          New term. New tools.
        </motion.p>
        <motion.h1
          id="hero-title"
          className="t-hero mt-2"
          initial={reduce ? false : { opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, ease: EASE, delay: 0.05 }}
        >
          Every great idea
          <br />
          starts in <RotatingWord />
        </motion.h1>
        <motion.p
          className="t-lead mx-auto mt-5 max-w-[620px]"
          initial={reduce ? false : { opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, ease: EASE, delay: 0.15 }}
        >
          Pens, paper and paints from the brands India learns with. Camlin, Faber-Castell, Classmate, Pilot, Kokuyo and more.
        </motion.p>
        <motion.div
          className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-4"
          initial={reduce ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, ease: EASE, delay: 0.25 }}
        >
          <Link href="/shop" className="btn btn-primary btn-lg min-w-[148px]">
            Shop now
          </Link>
          <button type="button" onClick={() => openKitBuilder()} className="group inline-flex items-center gap-1 text-[17px] font-medium" data-testid="hero-kit-prompt">
            <span className="ai-text">Build a kit with AI</span>
            <span className="text-[#7b3cf0] transition-transform group-hover:translate-x-0.5">›</span>
          </button>
        </motion.div>
      </motion.div>

      <div className="relative mx-auto mt-10 h-[360px] max-w-[1240px] px-4 sm:mt-14 sm:h-[460px] md:h-[520px] lg:h-[580px]">
        {pieces.map((p, i) => (
          <Floating key={p.src} p={p} i={i} progress={scrollYProgress} />
        ))}
      </div>
    </section>
  );
}
