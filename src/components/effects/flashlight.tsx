"use client";

// CLIENT COMPONENT: it listens to the mouse, which only exists in the browser.
//
// Flashlight mode (dark theme only, CSS hides it in light mode): a soft light
// follows the cursor and reveals hidden code doodles in the background.
// It sits BEHIND the page content, so text is never dimmed and stays readable.

import { useEffect, useRef } from "react";

export function Flashlight() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    // Phones and tablets have no hovering cursor: the light stays parked
    // near the top of the screen (its CSS default position).
    if (!window.matchMedia("(pointer: fine)").matches) return;

    let frame = 0;
    function handleMove(event: PointerEvent) {
      // requestAnimationFrame: update at most once per screen refresh, not on
      // every single mouse event. Keeps it smooth and cheap.
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        el!.style.setProperty("--fx", `${event.clientX}px`);
        el!.style.setProperty("--fy", `${event.clientY}px`);
      });
    }

    window.addEventListener("pointermove", handleMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", handleMove);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div ref={ref} className="flashlight" aria-hidden="true">
      <div className="flashlight-glow" />
      <div className="flashlight-reveal" />
    </div>
  );
}
