export function InkWellMark({ size = 26 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden>
      <path d="M9 13.5c0-1.4 1.1-2.5 2.5-2.5h9c1.4 0 2.5 1.1 2.5 2.5V25a3 3 0 0 1-3 3h-8a3 3 0 0 1-3-3V13.5Z" fill="#18223f" />
      <rect x="12" y="6.5" width="8" height="5" rx="1.4" fill="#18223f" />
      <path d="M10.5 19.2h11v5.6a2 2 0 0 1-2 2h-7a2 2 0 0 1-2-2v-5.6Z" fill="#2340b0" />
      <path d="M22.5 3.2c.6 1.7 2.4 2.5 2.4 4.4a2.4 2.4 0 0 1-4.8 0c0-1.9 1.8-2.7 2.4-4.4Z" fill="#2340b0" />
      <path d="M12.6 14.2h1.6v3.4h-1.6z" fill="#fbf8f1" opacity=".55" />
    </svg>
  );
}

export function Wordmark() {
  return (
    <span className="inline-flex items-center gap-2">
      <InkWellMark />
      <span className="font-display text-[1.35rem] leading-none tracking-tight">InkWell</span>
    </span>
  );
}
