"use client";

import Lenis from "lenis";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

/**
 * Site-wide feel: Lenis momentum scrolling (desktop only) and a gentle magnetic pull on
 * [data-magnetic] buttons. The system cursor is left alone. Skipped under
 * prefers-reduced-motion and on touch devices.
 */
export function Experience() {
  const pathname = usePathname();
  const lenisRef = useRef<Lenis | null>(null);

  // ---------- smooth scroll ----------
  useEffect(() => {
    const fine = matchMedia("(pointer: fine)").matches;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!fine || reduce) return;
    const lenis = new Lenis({
      autoRaf: true,
      lerp: 0.11,
      wheelMultiplier: 1,
      // Scrollable panels (drawers, dialogs, menus, lists) keep their own native scroll.
      prevent: (node: HTMLElement) =>
        !!node.closest?.("[role=dialog], [data-lenis-prevent], [role=listbox], [role=menu], .overflow-y-auto, .overflow-auto, .overflow-y-scroll"),
    });
    lenisRef.current = lenis;
    // When something locks the page (menus, sheets set body overflow), pause.
    const sync = () => (document.body.style.overflow === "hidden" ? lenis.stop() : lenis.start());
    const mo = new MutationObserver(sync);
    mo.observe(document.body, { attributes: true, attributeFilter: ["style"] });
    return () => {
      mo.disconnect();
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  // New page: start at the top (Lenis keeps its own target otherwise).
  useEffect(() => {
    if (!window.location.hash) lenisRef.current?.scrollTo(0, { immediate: true });
  }, [pathname]);

  // ---------- magnetic buttons ----------
  useEffect(() => {
    const fine = matchMedia("(pointer: fine) and (hover: hover)").matches;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!fine || reduce) return;
    let magnet: HTMLElement | null = null;
    const release = () => {
      if (magnet) magnet.style.transform = "";
      magnet = null;
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const m = (e.target as Element | null)?.closest?.("[data-magnetic]") as HTMLElement | null;
      if (m !== magnet) release();
      magnet = m;
      if (!magnet) return;
      const b = magnet.getBoundingClientRect();
      magnet.style.transition = "transform .25s cubic-bezier(.22,1,.36,1)";
      magnet.style.transform = `translate(${(e.clientX - (b.left + b.width / 2)) * 0.2}px, ${(e.clientY - (b.top + b.height / 2)) * 0.3}px)`;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerleave", release);
    window.addEventListener("blur", release);
    return () => {
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", release);
      window.removeEventListener("blur", release);
      release();
    };
  }, []);

  return null;
}
