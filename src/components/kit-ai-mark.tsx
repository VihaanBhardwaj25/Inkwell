"use client";

import clsx from "clsx";
import { motion } from "motion/react";
import { useId } from "react";

/** Gradient text that stays legible on dark glass (lighter stops than `.ai-text`). */
export const AI_TEXT_ON_DARK =
  "bg-[linear-gradient(90deg,#9db3ff,#b9c8ff_35%,#c9d5ff_65%,#e3e9ff)] bg-clip-text text-transparent [-webkit-background-clip:text]";

/** Four-point sparkle filled with the Apple-Intelligence style gradient. */
export function AiSparkle({ size = 16, className, mono }: { size?: number; className?: string; mono?: boolean }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden className={clsx("shrink-0", className)}>
      {!mono && (
        <defs>
          <linearGradient id={`g${id}`} x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#9db3ff" />
            <stop offset="0.35" stopColor="#b9c8ff" />
            <stop offset="0.65" stopColor="#c9d5ff" />
            <stop offset="1" stopColor="#e3e9ff" />
          </linearGradient>
        </defs>
      )}
      <path
        d="M10.2 3.2c.5 4.3 2.9 6.7 7.2 7.2-4.3.5-6.7 2.9-7.2 7.2-.5-4.3-2.9-6.7-7.2-7.2 4.3-.5 6.7-2.9 7.2-7.2Z"
        fill={mono ? "currentColor" : `url(#g${id})`}
      />
      <path d="M18.4 14.6c.2 1.9 1.3 3 3.2 3.2-1.9.2-3 1.3-3.2 3.2-.2-1.9-1.3-3-3.2-3.2 1.9-.2 3-1.3 3.2-3.2Z" fill={mono ? "currentColor" : `url(#g${id})`} opacity=".85" />
    </svg>
  );
}

/** Small spinning gradient orb with a sparkle, used as the Kit Builder's mark. */
export function AiOrb({ size = 36, className }: { size?: number; className?: string }) {
  return (
    <span aria-hidden className={clsx("ai-gradient relative grid shrink-0 place-items-center rounded-full animate-ai-spin", className)} style={{ width: size, height: size }}>
      <span className="absolute inset-[1.5px] rounded-full bg-[#0c0e14]" />
      <AiSparkle size={Math.round(size * 0.5)} className="relative" />
    </span>
  );
}

const BLOBS = [
  { color: "#2b59ff", className: "left-[6%] w-[46%]", opacity: 0.5, drift: { x: [0, 60, -10, 0], y: [0, 24, -8, 0] }, duration: 19 },
  { color: "#5b7bff", className: "left-[34%] w-[40%]", opacity: 0.48, drift: { x: [0, -50, 30, 0], y: [0, -10, 20, 0] }, duration: 23 },
  { color: "#6f8cff", className: "left-[60%] w-[34%]", opacity: 0.32, drift: { x: [0, -30, 40, 0], y: [0, 18, 0, 0] }, duration: 27 },
];

/** Soft, slowly drifting colour field for dark AI surfaces. Transform-only animation, so it stays cheap. */
export function AiAurora({ className, intensity = 1 }: { className?: string; intensity?: number }) {
  return (
    <div aria-hidden className={clsx("pointer-events-none absolute", className)}>
      {BLOBS.map((b) => (
        <motion.div
          key={b.color}
          className={clsx("absolute top-0 h-full rounded-full blur-[80px] sm:blur-[110px]", b.className)}
          style={{ background: b.color, opacity: b.opacity * intensity }}
          animate={b.drift}
          transition={{ duration: b.duration, repeat: Infinity, ease: "easeInOut" }}
        />
      ))}
    </div>
  );
}
