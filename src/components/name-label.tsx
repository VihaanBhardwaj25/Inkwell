"use client";

import clsx from "clsx";
import { Check, Tag } from "lucide-react";
import { useState } from "react";
import { formatINR } from "@/lib/money";
import { LABEL_FEE, LABEL_MAX_CHARS } from "@/lib/pricing";
import { useCart } from "./providers";

/** The printed label preview: a die-cut school name sticker. */
export function LabelPreview({ name, compact }: { name: string; compact?: boolean }) {
  const shown = name.trim() || "Your name here";
  return (
    <div
      aria-label={`Label preview: ${shown}`}
      className={clsx(
        "relative overflow-hidden rounded-[14px] bg-white shadow-[0_1px_0_rgb(24_34_63/0.06),0_8px_18px_-10px_rgb(24_34_63/0.35)]",
        compact ? "w-44" : "w-full max-w-[17rem]",
      )}
      style={{ aspectRatio: "2.2 / 1" }}
    >
      <div className="absolute inset-y-0 left-0 w-[22%] bg-[color:var(--color-cobalt)]">
        <svg viewBox="0 0 40 60" className="absolute inset-0 m-auto h-[62%] w-[62%]" aria-hidden>
          <path d="M20 4c3 7 10 11 10 20a10 10 0 0 1-20 0c0-9 7-13 10-20Z" fill="#fbf8f1" />
          <path d="M8 46h24v3H8zM8 52h16v3H8z" fill="#fbf8f1" opacity=".55" />
        </svg>
      </div>
      <div className="absolute inset-y-0 left-[22%] right-0 flex flex-col justify-center px-3">
        <span className="text-[9px] font-semibold text-[color:var(--color-faint)]">This belongs to</span>
        <span
          className={clsx(
            "font-[family-name:var(--font-hand)] leading-tight text-[color:var(--color-ink)]",
            compact ? "text-base" : "text-[1.35rem]",
            !name.trim() && "text-[color:var(--color-faint)]",
          )}
          style={{ wordBreak: "break-word" }}
          data-testid="label-preview-name"
        >
          {shown}
        </span>
        <span className="mt-1 h-px w-full bg-[repeating-linear-gradient(90deg,rgb(24_34_63/0.25)_0_4px,transparent_4px_8px)]" />
      </div>
    </div>
  );
}

export function NameLabelEditor({ variant = "drawer" }: { variant?: "drawer" | "page" }) {
  const { cart, setLabel } = useCart();
  const [enabled, setEnabled] = useState(Boolean(cart.labelName));
  const [value, setValue] = useState(cart.labelName ?? "");
  const [saving, setSaving] = useState(false);

  const [seenLabel, setSeenLabel] = useState(cart.labelName);
  if (seenLabel !== cart.labelName) {
    setSeenLabel(cart.labelName);
    setEnabled(Boolean(cart.labelName));
    setValue(cart.labelName ?? "");
  }

  const remaining = LABEL_MAX_CHARS - value.length;
  const dirty = (cart.labelName ?? "") !== value.trim();

  const save = async (next: string | null) => {
    setSaving(true);
    await setLabel(next);
    setSaving(false);
  };

  return (
    <section
      className={clsx("rounded-[16px] bg-[color:var(--color-paper)] p-4 shadow-[inset_0_0_0_1px_rgb(24_34_63/0.08)]", variant === "page" && "p-5")}
      data-testid="name-label-editor"
    >
      <label className="flex cursor-pointer items-start gap-3">
        <input
          type="checkbox"
          className="mt-1 h-4 w-4 accent-[color:var(--color-cobalt)]"
          checked={enabled}
          onChange={async (e) => {
            setEnabled(e.target.checked);
            if (!e.target.checked && cart.labelName) await save(null);
          }}
          data-testid="label-toggle"
        />
        <span className="flex-1">
          <span className="flex items-center gap-2 font-semibold">
            <Tag size={16} className="text-[color:var(--color-cobalt)]" />
            Add personalised name labels
            <span className="ml-auto font-semibold" data-tabular>
              +{formatINR(LABEL_FEE)}
            </span>
          </span>
          <span className="mt-0.5 block text-sm text-[color:var(--color-graphite)]">
            A sheet of 36 waterproof stickers for notebooks, boxes and bottles.
          </span>
        </span>
      </label>

      {enabled && (
        <div className="mt-4 space-y-3">
          <div>
            <div className="mb-1.5 flex items-baseline justify-between">
              <label htmlFor={`label-${variant}`} className="text-sm font-semibold text-[color:var(--color-ink-soft)]">
                Name to print
              </label>
              <span
                className={clsx("text-xs font-semibold", remaining <= 3 ? "text-[color:var(--color-terracotta)]" : "text-[color:var(--color-graphite)]")}
                data-tabular
                aria-live="polite"
                data-testid="label-counter"
              >
                {value.length}/{LABEL_MAX_CHARS}
              </span>
            </div>
            <div className="flex gap-2">
              <input
                id={`label-${variant}`}
                className="field"
                maxLength={LABEL_MAX_CHARS}
                value={value}
                placeholder="e.g. Aarav Sharma"
                onChange={(e) => setValue(e.target.value.slice(0, LABEL_MAX_CHARS))}
                data-testid="label-input"
              />
              <button
                type="button"
                className="btn btn-ink btn-sm shrink-0"
                disabled={!value.trim() || !dirty || saving}
                onClick={() => save(value)}
                data-testid="label-save"
              >
                {saving ? "Saving…" : cart.labelName && !dirty ? <><Check size={15} /> Added</> : "Add labels"}
              </button>
            </div>
          </div>
          <LabelPreview name={value} />
        </div>
      )}
    </section>
  );
}
