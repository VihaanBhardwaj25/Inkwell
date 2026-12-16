"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { AddClassListButton } from "./class-list-actions";

/**
 * Frosted buy bar that appears once the hero's call to action scrolls away:
 * a slim bar under the global nav on larger screens, a floating pill above the home indicator on phones.
 */
export function ClassListBuyBar({ targetId, classListId, name, price }: { targetId: string; classListId: number; name: string; price: string }) {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const el = document.getElementById(targetId);
    if (!el) return;
    let frame = 0;
    // A scroll check (not an IntersectionObserver) so fast flings and jumps past the CTA still count.
    const check = () => {
      frame = 0;
      setShow(el.getBoundingClientRect().bottom < 52);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(check);
    };
    check();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [targetId]);

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          key="bar"
          className="fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom)_+_12px)] z-40 sm:inset-x-0 sm:bottom-auto sm:top-[var(--hdr,72px)]"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 16 }}
          transition={{ type: "spring", stiffness: 380, damping: 36 }}
        >
          <div className="glass-strong flex items-center justify-between gap-3 rounded-full !bg-paper/90 py-1.5 pl-5 pr-1.5 shadow-float ring-1 ring-black/[0.06] sm:rounded-none sm:border-b sm:border-hair sm:px-0 sm:py-2 sm:shadow-none sm:ring-0">
            <div className="mx-auto flex w-full max-w-[1240px] items-center justify-between gap-3 sm:px-6">
              <div className="min-w-0 leading-tight">
                <p className="truncate text-[14px] font-semibold sm:text-[17px] sm:tracking-[-0.018em]">{name}</p>
                <p className="text-[13px] text-ink-2 sm:hidden" data-tabular>
                  {price}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-4">
                <p className="hidden text-[15px] text-ink-2 sm:block" data-tabular>
                  {price}
                </p>
                <AddClassListButton classListId={classListId} label="Add list to cart" className="btn-sm !px-4 !text-[15px]" />
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
