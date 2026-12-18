"use client";

import clsx from "clsx";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useState, type KeyboardEvent } from "react";

/**
 * Tuning knobs for the "In stock only" switch. Everything visual lives here.
 */
export const SWITCH_MOTION = {
  // Thumb glide: a crisp spring with a small, natural settle.
  spring: { type: "spring", stiffness: 500, damping: 30, mass: 0.8 } as const,
  // Press "squish": how many px the thumb stretches toward its direction of travel.
  squishPx: 4,
  // One-off pulse ring on OFF -> ON.
  pulse: { scaleTo: 1.55, opacityFrom: 0.35, durationS: 0.55, ease: [0.22, 1, 0.36, 1] as const },
  // Track colour cross-fade (ms).
  trackFadeMs: 260,
};

const TRACK_W = 46;
const TRACK_H = 28;
const PAD = 2;
const THUMB = TRACK_H - PAD * 2; // 24
const TRAVEL = TRACK_W - THUMB - PAD * 2; // 18

/**
 * An iOS-style switch with an optimistic local state: it flips and animates the instant it is
 * pressed, independent of the filter's URL/transition re-render (`onToggle` runs after).
 * Keeps native checkbox semantics: role="switch", aria-checked, Space toggles; Enter toggles too.
 */
export function StockSwitch({ checked, onToggle, label }: { checked: boolean; onToggle: () => void; label: string }) {
  const reduce = useReducedMotion();
  const [on, setOn] = useState(checked);
  const [seen, setSeen] = useState(checked);
  const [pressed, setPressed] = useState(false);
  const [pulseKey, setPulseKey] = useState(0);

  // Follow outside changes (filter chips, "Clear filters", back/forward).
  if (checked !== seen) {
    setSeen(checked);
    setOn(checked);
  }

  const flip = () => {
    const next = !on;
    setOn(next);
    if (next && !reduce) setPulseKey((k) => k + 1);
    // Let the glide start (on the compositor) before the filter's grid re-render takes the
    // main thread: hand the URL update over two frames later.
    requestAnimationFrame(() => requestAnimationFrame(onToggle));
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      flip();
    }
  };

  const squish = pressed && !reduce ? SWITCH_MOTION.squishPx : 0;
  // Stretch toward the direction of travel: rightward when off, leftward when on.
  const thumbX = on ? TRAVEL - squish : 0;

  return (
    <span
      className="relative inline-flex shrink-0"
      style={{ width: TRACK_W, height: TRACK_H }}
      onPointerDown={() => setPressed(true)}
      onPointerUp={() => setPressed(false)}
      onPointerLeave={() => setPressed(false)}
      onPointerCancel={() => setPressed(false)}
    >
      <input
        type="checkbox"
        role="switch"
        aria-checked={on}
        aria-label={label}
        className="peer absolute inset-0 z-10 m-0 h-full w-full cursor-pointer opacity-0"
        checked={on}
        onChange={flip}
        onKeyDown={onKeyDown}
        onBlur={() => setPressed(false)}
        data-testid="filter-in-stock"
      />

      {/* Track: neutral (off) cross-fades to emerald (on), with a soft inset for depth. */}
      <span
        aria-hidden
        className={clsx(
          "absolute inset-0 rounded-full shadow-[inset_0_1px_2px_rgb(0_0_0/0.14),inset_0_0_0_0.5px_rgb(0_0_0/0.06)] transition-colors",
          "peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent",
          on ? "bg-success motion-safe:animate-[switch-breathe_3.2s_ease-in-out_infinite]" : "bg-[#e3e3e8]",
        )}
        style={{ transitionDuration: `${SWITCH_MOTION.trackFadeMs}ms` }}
      />

      {/* One soft emerald ring on activation, fading to nothing. */}
      <AnimatePresence>
        {pulseKey > 0 && (
          <motion.span
            key={pulseKey}
            aria-hidden
            className="pointer-events-none absolute inset-0 rounded-full border-2 border-success"
            initial={{ scale: 1, opacity: SWITCH_MOTION.pulse.opacityFrom }}
            animate={{ scale: SWITCH_MOTION.pulse.scaleTo, opacity: 0 }}
            transition={{ duration: SWITCH_MOTION.pulse.durationS, ease: SWITCH_MOTION.pulse.ease }}
          />
        )}
      </AnimatePresence>

      {/* Thumb: crisp white with a clean elevation shadow. */}
      <motion.span
        aria-hidden
        className="pointer-events-none absolute rounded-full bg-white shadow-[0_2px_5px_rgb(0_0_0/0.16),0_1px_1px_rgb(0_0_0/0.06),0_0_0_0.5px_rgb(0_0_0/0.04)]"
        style={{ left: PAD, top: PAD, height: THUMB }}
        initial={false}
        // `transform` (not `x`) so Motion can run the glide off the main thread.
        animate={{ transform: `translateX(${thumbX}px)`, width: THUMB + squish }}
        transition={reduce ? { duration: 0 } : SWITCH_MOTION.spring}
      />
    </span>
  );
}
