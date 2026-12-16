"use client";

import { ArrowUp, Sparkles } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { KIT_EXAMPLES } from "../kit-builder";
import { useKitModal } from "../providers";

export function KitPrompt() {
  const { openKitBuilder } = useKitModal();
  const [value, setValue] = useState("");
  const [hint, setHint] = useState(0);

  useEffect(() => {
    if (value) return;
    const t = setInterval(() => setHint((h) => (h + 1) % KIT_EXAMPLES.length), 3200);
    return () => clearInterval(t);
  }, [value]);

  const submit = (text: string) => openKitBuilder(text.trim() || KIT_EXAMPLES[hint]);

  return (
    <div className="mx-auto w-full max-w-[680px]">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit(value);
        }}
        className="ai-ring ai-glow relative rounded-full"
      >
        <div className="relative flex items-center gap-3 rounded-full bg-[#0c0e14] py-2 pl-5 pr-2 ring-1 ring-inset ring-cobalt/30">
          <Sparkles size={20} className="shrink-0 text-[#b9c8ff]" />
          <label htmlFor="home-kit" className="sr-only">
            Describe the kit you need
          </label>
          <div className="relative min-w-0 flex-1">
            <input
              id="home-kit"
              value={value}
              onChange={(e) => setValue(e.target.value.slice(0, 300))}
              className="relative z-10 w-full bg-transparent py-2.5 text-[17px] text-white outline-none sm:text-[19px]"
              autoComplete="off"
            />
            <AnimatePresence mode="wait">
              {!value && (
                <motion.span
                  key={hint}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.35 }}
                  className="pointer-events-none absolute inset-0 block truncate py-2.5 text-[17px] text-white/45 sm:text-[19px]"
                  aria-hidden
                >
                  {KIT_EXAMPLES[hint]}
                </motion.span>
              )}
            </AnimatePresence>
          </div>
          <button type="submit" aria-label="Build my kit" className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-cobalt text-white transition hover:scale-105 hover:bg-cobalt-deep active:scale-95">
            <ArrowUp size={20} strokeWidth={2.4} />
          </button>
        </div>
      </form>
      <div className="no-scrollbar -mx-5 mt-6 flex gap-2 overflow-x-auto px-5 sm:mx-0 sm:flex-wrap sm:justify-center sm:px-0">
        {KIT_EXAMPLES.slice(0, 4).map((ex) => (
          <button key={ex} type="button" onClick={() => submit(ex)} className="shrink-0 rounded-full bg-paper/[0.08] px-4 py-2 text-[14px] text-white/80 transition hover:bg-paper/[0.14] hover:text-white">
            {ex}
          </button>
        ))}
      </div>
    </div>
  );
}
