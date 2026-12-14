export function InkWellMark({ size = 22, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden className={className}>
      <path d="M12 1.8c2.9 4.1 7.2 8 7.2 12.6A7.2 7.2 0 0 1 4.8 14.4C4.8 9.8 9.1 5.9 12 1.8Z" fill="currentColor" />
      <path d="M8.6 14.6a3.4 3.4 0 0 0 3.4 3.4" stroke="#fff" strokeOpacity=".55" strokeWidth="1.6" strokeLinecap="round" fill="none" />
    </svg>
  );
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 ${className ?? ""}`}>
      <InkWellMark className="text-accent" />
      <span className="text-[19px] font-semibold leading-none tracking-[-0.035em]">InkWell</span>
    </span>
  );
}
