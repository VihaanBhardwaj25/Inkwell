"use client";

import clsx from "clsx";
import { Check, Loader2, Tag } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useId, useState } from "react";
import { formatINR } from "@/lib/money";
import { LABEL_FEE, LABEL_MAX_CHARS } from "@/lib/pricing";
import { InkWellMark } from "./logo";
import { useCart } from "./providers";

const EASE = [0.22, 1, 0.36, 1] as const;

/**
 * The printed label preview: a premium die-cut vinyl sticker.
 * Clean sans type, the InkWell drop mark, and a soft light sheen across the vinyl.
 */
export function LabelPreview({ name, compact }: { name: string; compact?: boolean }) {
  const trimmed = name.trim();
  const shown = trimmed || "Your name";
  const len = shown.length;
  const size = compact ? (len > 16 ? 14 : len > 12 ? 16 : 18) : len > 16 ? 18 : len > 12 ? 21 : 24;
  return (
    <div
      role="img"
      aria-label={`Label preview: ${shown}`}
      className={clsx(
        "group/label relative isolate overflow-hidden bg-paper",
        compact ? "w-full max-w-[232px] rounded-[12px]" : "w-full max-w-[340px] rounded-[16px]",
      )}
      style={{
        aspectRatio: "2.6 / 1",
        boxShadow:
          "0 0 0 0.5px rgb(0 0 0 / 0.07), 0 1px 1.5px rgb(0 0 0 / 0.06), 0 10px 24px -10px rgb(0 0 0 / 0.28), inset 0 1px 0 rgb(255 255 255), inset 0 -1px 0 rgb(0 0 0 / 0.035)",
        backgroundImage: "linear-gradient(180deg, #ffffff 0%, #f6f6f8 100%)",
      }}
    >
      {/* vinyl sheen: a soft diagonal band of light that drifts across on hover */}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 z-[2] bg-[length:260%_100%] bg-[position:100%_0] transition-[background-position] duration-[1400ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/label:bg-[position:0%_0]"
        style={{
          backgroundImage:
            "linear-gradient(105deg, rgb(255 255 255 / 0) 34%, rgb(255 255 255 / 0.85) 46%, rgb(255 255 255 / 0.35) 52%, rgb(255 255 255 / 0) 62%)",
        }}
      />
      <div className={clsx("relative z-[1] flex h-full items-center", compact ? "gap-2.5 px-3.5" : "gap-4 px-5 sm:px-6")}>
        <span
          className={clsx("grid shrink-0 place-items-center bg-ink text-white", compact ? "h-8 w-8 rounded-[9px]" : "h-11 w-11 rounded-[12px]")}
          style={{ backgroundImage: "linear-gradient(160deg, #232838 0%, #11131a 55%, #0c0e14 100%)" }}
        >
          <InkWellMark size={compact ? 17 : 23} />
        </span>
        <span className="flex min-w-0 flex-col">
          <span
            className={clsx("font-semibold leading-[1.08] tracking-[-0.03em]", trimmed ? "text-ink" : "text-ink-3")}
            style={{ fontSize: size, wordBreak: "break-word" }}
            data-testid="label-preview-name"
          >
            {shown}
          </span>
        </span>
      </div>
    </div>
  );
}

export function NameLabelEditor({ variant = "drawer" }: { variant?: "drawer" | "page" }) {
  const { cart, setLabel } = useCart();
  const [enabled, setEnabled] = useState(Boolean(cart.labelName));
  const [value, setValue] = useState(cart.labelName ?? "");
  const [saving, setSaving] = useState(false);
  const uid = useId();

  const [seenLabel, setSeenLabel] = useState(cart.labelName);
  if (seenLabel !== cart.labelName) {
    setSeenLabel(cart.labelName);
    setEnabled(Boolean(cart.labelName));
    setValue(cart.labelName ?? "");
  }

  const remaining = LABEL_MAX_CHARS - value.length;
  const dirty = (cart.labelName ?? "") !== value.trim();
  const saved = Boolean(cart.labelName) && !dirty;
  const page = variant === "page";
  const inputId = `label-${variant}-${uid}`;

  const save = async (next: string | null) => {
    setSaving(true);
    await setLabel(next);
    setSaving(false);
  };

  return (
    <section
      className={clsx(page ? "card rounded-[28px] p-5 sm:p-7" : "rounded-[20px] bg-tile p-4")}
      data-testid="name-label-editor"
      aria-label="Name labels"
    >
      <label className="flex min-h-[44px] cursor-pointer items-center gap-3.5">
        <span
          aria-hidden
          className={clsx(
            "grid shrink-0 place-items-center rounded-[12px] transition-colors duration-300",
            page ? "h-11 w-11" : "h-10 w-10",
            enabled ? "bg-accent text-accent-ink" : page ? "bg-tile text-ink-2" : "bg-paper text-ink-2",
          )}
        >
          <Tag size={page ? 19 : 17} strokeWidth={2} />
        </span>
        <span className="min-w-0 flex-1">
          <span className={clsx("block font-semibold tracking-[-0.016em]", page ? "text-[17px]" : "text-[15px]")}>
            Name labels <span className="font-normal text-ink-2" data-tabular>+{formatINR(LABEL_FEE)}</span>
          </span>
          <span className={clsx("block text-ink-2", page ? "t-small mt-0.5" : "text-[13px] leading-snug")}>
            36 waterproof stickers for notebooks, boxes and bottles.
          </span>
        </span>
        <input
          type="checkbox"
          role="switch"
          aria-label="Add personalised name labels"
          className="relative h-[31px] w-[51px] shrink-0 cursor-pointer appearance-none rounded-full bg-black/[0.12] transition-colors duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] before:absolute before:left-[2px] before:top-[2px] before:h-[27px] before:w-[27px] before:rounded-full before:bg-paper before:shadow-[0_3px_8px_rgb(0_0_0/0.15),0_1px_1px_rgb(0_0_0/0.16)] before:transition-transform before:duration-300 before:ease-[cubic-bezier(0.22,1,0.36,1)] checked:bg-accent checked:before:translate-x-[20px] disabled:opacity-50"
          checked={enabled}
          disabled={saving && !enabled}
          onChange={async (e) => {
            setEnabled(e.target.checked);
            if (!e.target.checked && cart.labelName) await save(null);
          }}
          data-testid="label-toggle"
        />
      </label>

      <AnimatePresence initial={false}>
        {enabled && (
          <motion.div
            key="editor"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.45, ease: EASE }}
            className="overflow-hidden"
          >
            <div className={clsx(page ? "pt-6" : "pt-4")}>
              <div className="flex gap-2">
                <div className="relative min-w-0 flex-1">
                  <label htmlFor={inputId} className="sr-only">
                    Name to print
                  </label>
                  <input
                    id={inputId}
                    className={clsx("field pr-[4.25rem]", !page && "!py-[0.7rem] text-[16px]")}
                    maxLength={LABEL_MAX_CHARS}
                    value={value}
                    placeholder="Name to print"
                    autoComplete="off"
                    spellCheck={false}
                    onChange={(e) => setValue(e.target.value.slice(0, LABEL_MAX_CHARS))}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && value.trim() && dirty && !saving) {
                        e.preventDefault();
                        save(value);
                      }
                    }}
                    data-testid="label-input"
                  />
                  <span
                    className={clsx(
                      "pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[13px] font-medium transition-colors",
                      remaining <= 3 ? "text-warning" : "text-ink-3",
                    )}
                    data-tabular
                    aria-live="polite"
                    data-testid="label-counter"
                  >
                    {value.length}/{LABEL_MAX_CHARS}
                  </span>
                </div>
                <button
                  type="button"
                  className={clsx("btn shrink-0 !px-5", saved ? "btn-secondary !opacity-100" : "btn-primary", !page && "btn-sm !min-h-[46px]")}
                  disabled={!value.trim() || !dirty || saving}
                  onClick={() => save(value)}
                  data-testid="label-save"
                >
                  {saving ? (
                    <>
                      <Loader2 size={15} className="animate-spin" /> Saving
                    </>
                  ) : saved ? (
                    <>
                      <Check size={15} strokeWidth={2.6} className="text-success" /> Added
                    </>
                  ) : cart.labelName ? (
                    "Update"
                  ) : (
                    "Add"
                  )}
                </button>
              </div>

              <div
                className={clsx(
                  "mt-3 flex flex-col items-center justify-center rounded-[16px]",
                  page ? "bg-tile px-5 py-8 sm:py-10" : "bg-[#eaeaef] px-4 py-6",
                )}
              >
                <LabelPreview name={value} />
                <p className="t-micro mt-4 text-ink-3">Preview · printed on waterproof vinyl, 36 per sheet</p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
