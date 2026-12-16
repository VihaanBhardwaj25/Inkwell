"use client";

import clsx from "clsx";
import { motion, useReducedMotion } from "motion/react";
import { useState } from "react";
import { formatINR } from "@/lib/money";

export type RevenueDay = {
  /** YYYY-MM-DD in IST */
  key: string;
  /** "13 Dec" */
  label: string;
  /** "Sun, 13 Dec" */
  long: string;
  /** paise */
  revenue: number;
  orders: number;
};

const EASE = [0.22, 1, 0.36, 1] as const;
const compact = new Intl.NumberFormat("en-IN", { notation: "compact", maximumFractionDigits: 1 });
const full = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });

function niceScale(maxRupees: number) {
  if (maxRupees <= 0) return { top: 1000, ticks: [0, 500, 1000] };
  const raw = maxRupees / 3;
  const p = 10 ** Math.floor(Math.log10(raw));
  const f = raw / p;
  const step = (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p;
  const top = Math.ceil(maxRupees / step) * step;
  const ticks: number[] = [];
  for (let t = 0; t <= top + step / 2; t += step) ticks.push(t);
  return { top, ticks };
}

function tick(rupees: number, top: number) {
  return `₹${top >= 10000 ? compact.format(rupees) : full.format(rupees)}`;
}

/** Single-series column chart: revenue per day. Hover or arrow keys for a day's figures. */
export function RevenueChart({ days }: { days: RevenueDay[] }) {
  const reduce = useReducedMotion();
  const [active, setActive] = useState<number | null>(null);
  const total = days.reduce((s, d) => s + d.revenue, 0);
  const orderCount = days.reduce((s, d) => s + d.orders, 0);
  const max = Math.max(0, ...days.map((d) => d.revenue)) / 100;
  const { top, ticks } = niceScale(max);
  const n = days.length;
  const labelEvery = n > 14 ? 7 : n > 7 ? 3 : 1;
  const a = active != null ? days[active] : null;

  return (
    <div>
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <p className="text-[30px] font-semibold leading-none tracking-[-0.03em] sm:text-[34px]">{formatINR(total)}</p>
        <p className="text-[13px] text-ink-2" data-tabular>
          {orderCount} {orderCount === 1 ? "order" : "orders"}
          {orderCount > 0 && <> · {formatINR(Math.round(total / orderCount / 100) * 100)} average</>}
        </p>
      </div>

      <div
        className="relative mt-7 select-none outline-none focus-visible:rounded-[12px] focus-visible:ring-4 focus-visible:ring-accent/20"
        tabIndex={0}
        role="group"
        aria-label="Revenue by day. Use the arrow keys to step through days."
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") setActive((i) => Math.min(n - 1, (i ?? n - 2) + 1));
          else if (e.key === "ArrowLeft") setActive((i) => Math.max(0, (i ?? n) - 1));
          else if (e.key === "Escape") setActive(null);
          else return;
          e.preventDefault();
        }}
        onBlur={() => setActive(null)}
        onPointerLeave={() => setActive(null)}
      >
        <div className="relative h-[168px] sm:h-[200px]" aria-hidden>
          {/* gridlines + y ticks */}
          {ticks.map((t) => (
            <div key={t} className="absolute inset-x-0 flex items-center" style={{ bottom: `${(t / top) * 100}%` }}>
              <span className="w-12 shrink-0 translate-y-[-50%] pr-2 text-right text-[11px] text-ink-3" data-tabular>
                {tick(t, top)}
              </span>
              <span className={clsx("h-px flex-1", t === 0 ? "bg-black/[0.14]" : "bg-black/[0.06]")} />
            </div>
          ))}

          {/* columns */}
          <div className="absolute inset-y-0 left-12 right-0 flex">
            {days.map((d, i) => {
              const h = top > 0 ? (d.revenue / 100 / top) * 100 : 0;
              const on = active === i;
              return (
                <div key={d.key} className="relative h-full flex-1" onPointerEnter={() => setActive(i)} onPointerDown={() => setActive(i)}>
                  <span className={clsx("absolute inset-x-[1px] inset-y-0 rounded-[6px] transition-colors duration-150", on && "bg-black/[0.035]")} />
                  {d.revenue > 0 && (
                    <motion.span
                      className={clsx(
                        "absolute bottom-0 left-1/2 w-[62%] max-w-[22px] -translate-x-1/2 origin-bottom rounded-t-[4px] transition-colors duration-150",
                        on ? "bg-[#1d3fd0]" : active != null ? "bg-accent/70" : "bg-accent",
                      )}
                      style={{ height: `${h}%` }}
                      initial={reduce ? false : { scaleY: 0 }}
                      animate={{ scaleY: 1 }}
                      transition={{ duration: 0.8, ease: EASE, delay: 0.15 + i * 0.012 }}
                    />
                  )}
                </div>
              );
            })}
          </div>

          {/* tooltip */}
          {a && active != null && (
            <div
              className="pointer-events-none absolute z-10"
              style={{
                left: `calc(3rem + (100% - 3rem) * ${(active + 0.5) / n})`,
                bottom: `calc(${Math.min(100, (a.revenue / 100 / top) * 100)}% + 10px)`,
              }}
            >
              <div
                className={clsx(
                  "glass-strong w-max rounded-[12px] px-3 py-2 shadow-float ring-1 ring-black/[0.06]",
                  active < n * 0.2 ? "-translate-x-3" : active > n * 0.8 ? "-translate-x-[calc(100%-12px)]" : "-translate-x-1/2",
                )}
              >
                <p className="text-[15px] font-semibold leading-tight" data-tabular>
                  {formatINR(a.revenue)}
                </p>
                <p className="mt-0.5 text-[12px] text-ink-2" data-tabular>
                  {a.orders ? `${a.orders} ${a.orders === 1 ? "order" : "orders"}` : "No orders"} · {a.long}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* x labels */}
        <div className="relative ml-12 mt-2 h-4" aria-hidden>
          {days.map((d, i) =>
            i % labelEvery === 0 || i === n - 1
              ? (i === n - 1 || n - 1 - i >= labelEvery / 2) && (
                  <span
                    key={d.key}
                    className={clsx(
                      "absolute top-0 whitespace-nowrap text-[11px] text-ink-3",
                      i === 0 ? "translate-x-0" : i === n - 1 ? "-translate-x-full" : "-translate-x-1/2",
                    )}
                    style={{ left: i === n - 1 ? "100%" : i === 0 ? "0%" : `${((i + 0.5) / n) * 100}%` }}
                    data-tabular
                  >
                    {i === n - 1 ? "Today" : d.label}
                  </span>
                )
              : null,
          )}
        </div>
      </div>

      {/* table view for assistive tech */}
      <table className="sr-only">
        <caption>Revenue by day, last {n} days</caption>
        <thead>
          <tr>
            <th scope="col">Day</th>
            <th scope="col">Revenue</th>
            <th scope="col">Orders</th>
          </tr>
        </thead>
        <tbody>
          {days.map((d) => (
            <tr key={d.key}>
              <th scope="row">{d.long}</th>
              <td>{formatINR(d.revenue)}</td>
              <td>{d.orders}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
