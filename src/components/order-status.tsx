import clsx from "clsx";
import type { OrderStatus } from "@/db/schema";

const STEPS: OrderStatus[] = ["placed", "packed", "shipped", "delivered"];

export function StatusPill({ status }: { status: OrderStatus }) {
  return (
    <span
      className={clsx(
        "inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold capitalize",
        status === "delivered" && "bg-[color:var(--color-viridian)]/12 text-[color:var(--color-viridian)]",
        status === "shipped" && "bg-[color:var(--color-cobalt)]/10 text-[color:var(--color-cobalt)]",
        (status === "placed" || status === "packed") && "bg-[color:var(--color-ochre)]/15 text-[#8a5a00]",
        status === "cancelled" && "bg-[color:var(--color-danger)]/10 text-[color:var(--color-danger)]",
      )}
      data-testid="order-status"
    >
      {status}
    </span>
  );
}

export function StatusTrack({ status }: { status: OrderStatus }) {
  if (status === "cancelled") return <StatusPill status={status} />;
  const at = STEPS.indexOf(status);
  return (
    <ol className="grid grid-cols-4 gap-2" aria-label={`Order status: ${status}`}>
      {STEPS.map((s, i) => (
        <li key={s} className="text-xs">
          <span className={clsx("block h-1.5 rounded-full", i <= at ? "bg-[color:var(--color-cobalt)]" : "bg-[color:var(--color-ink)]/10")} />
          <span className={clsx("mt-1.5 block capitalize", i <= at ? "font-semibold" : "text-[color:var(--color-faint)]")}>{s}</span>
        </li>
      ))}
    </ol>
  );
}
