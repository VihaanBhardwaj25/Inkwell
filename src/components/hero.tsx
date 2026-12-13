"use client";

import { Sparkles } from "lucide-react";
import Image from "next/image";
import { useEffect, useState } from "react";
import { KIT_EXAMPLES } from "./kit-builder";
import { useKitModal } from "./providers";

type Pin = { src: string; alt: string };

/** Writes each example prompt out letter by letter — the one ambient motion on the page. */
function useHandwriting(lines: string[]) {
  const [text, setText] = useState("");
  const [idx, setIdx] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const t = setTimeout(() => setText(lines[0]), 0);
      return () => clearTimeout(t);
    }
    let i = 0;
    let line = 0;
    let timer: ReturnType<typeof setTimeout>;
    let cycles = 0;
    const step = () => {
      const target = lines[line];
      if (i <= target.length) {
        setText(target.slice(0, i));
        i++;
        timer = setTimeout(step, 38 + Math.random() * 40);
      } else {
        cycles++;
        if (cycles >= lines.length) return; // write each once, then rest on the last
        timer = setTimeout(() => {
          i = 0;
          line = (line + 1) % lines.length;
          setIdx(line);
          step();
        }, 2200);
      }
    };
    timer = setTimeout(step, 600);
    return () => clearTimeout(timer);
  }, [lines]);
  return { text, current: lines[idx] };
}

export function Hero({ pins }: { pins: Pin[] }) {
  const { openKitBuilder } = useKitModal();
  const { text, current } = useHandwriting(KIT_EXAMPLES.slice(0, 3));

  return (
    <section className="px-3 pt-4 sm:px-5">
      <div
        className="ruled relative mx-auto max-w-[76rem] overflow-hidden rounded-[28px] shadow-[var(--shadow-paper)] [--margin-x:2.6rem] [--rule-gap:2.4rem] sm:[--margin-x:4.5rem] lg:[--rule-gap:2.6rem]"
      >
        {/* binder holes */}
        <div aria-hidden className="absolute left-3 top-0 hidden h-full flex-col justify-around py-16 sm:left-5 sm:flex">
          {[0, 1, 2].map((i) => (
            <span key={i} className="h-5 w-5 rounded-full bg-[color:var(--color-linen)] shadow-[inset_0_2px_3px_rgb(24_34_63/0.25)]" />
          ))}
        </div>

        <div className="grid gap-8 pb-[2.4rem] pl-[calc(var(--margin-x)+1rem)] pr-5 pt-[2.4rem] sm:pr-8 lg:grid-cols-[1.25fr_0.75fr] lg:pb-[5.2rem] lg:pl-[calc(var(--margin-x)+2rem)] lg:pt-[5.2rem]">
          <div className="relative">
            <p className="font-[family-name:var(--font-hand)] text-[1.15rem] leading-[var(--rule-gap)] text-[color:var(--color-cobalt)] lg:text-[1.3rem]">
              New session, new notebooks.
            </p>
            <h1 className="max-w-[17ch] translate-y-[0.35rem] text-[2.15rem] leading-[var(--rule-gap)] sm:text-[2.6rem] lg:translate-y-[0.7rem] lg:text-[3.85rem] lg:leading-[calc(var(--rule-gap)*2)]">
              Everything the school bag, the desk and the easel need.
            </h1>
            <p className="mt-[var(--rule-gap)] max-w-[46ch] text-[1.0625rem] leading-[var(--rule-gap)] text-[color:var(--color-ink-soft)]">
              Pens, paper, paints and ready-made class lists from Camlin, Faber-Castell, Classmate, Pilot and Kokuyo.
            </p>

            <div className="mt-[var(--rule-gap)] max-w-xl">
              <button
                type="button"
                onClick={() => openKitBuilder(current)}
                className="group flex w-full items-center gap-3 rounded-[16px] bg-white/70 p-2 pl-4 text-left shadow-[0_0_0_1px_rgb(24_34_63/0.1),0_10px_30px_-16px_rgb(24_34_63/0.35)] backdrop-blur transition hover:bg-white"
                data-testid="hero-kit-prompt"
              >
                <Sparkles size={18} className="shrink-0 text-[color:var(--color-cobalt)]" />
                <span className="min-h-[2rem] flex-1 truncate font-[family-name:var(--font-hand)] text-[1.15rem] leading-8 text-[color:var(--color-cobalt)] sm:text-[1.3rem]" aria-label="Describe a kit for the AI Kit Builder">
                  {text}
                  <span className="ml-0.5 inline-block h-5 w-[2px] translate-y-1 animate-pulse bg-[color:var(--color-cobalt)]" aria-hidden />
                </span>
                <span className="btn btn-primary btn-sm shrink-0">Build my kit</span>
              </button>
              <p className="mt-2 pl-1 text-sm text-[color:var(--color-graphite)]">
                The AI Kit Builder picks in-stock items within your budget and tells you why.
              </p>
            </div>
          </div>

          <div aria-hidden className="relative hidden min-h-[22rem] lg:block">
            {pins.slice(0, 3).map((p, i) => (
              <figure
                key={p.src}
                className="absolute w-[13.5rem] rounded-[6px] bg-white p-2 pb-7 shadow-[var(--shadow-lift)]"
                style={{
                  top: ["2%", "30%", "56%"][i],
                  left: ["8%", "42%", "4%"][i],
                  transform: `rotate(${[-6, 4, -2][i]}deg)`,
                  zIndex: [1, 2, 3][i],
                }}
              >
                <span className="absolute -top-3 left-1/2 h-6 w-20 -translate-x-1/2 rotate-[-3deg] rounded-[2px] opacity-80" style={{ background: ["#f6e45c", "#a9bfe3", "#e7a58c"][i], mixBlendMode: "multiply" }} />
                <div className="relative aspect-square overflow-hidden rounded-[3px] bg-[color:var(--color-linen)]">
                  <Image src={p.src} alt={p.alt} fill sizes="216px" className="object-cover" priority={i === 0} />
                </div>
              </figure>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
