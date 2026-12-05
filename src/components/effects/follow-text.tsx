"use client";

// CLIENT COMPONENT: follows the mouse, so it must run in the browser.
//
// Follow text: while your cursor is inside this area, a short phrase trails
// behind it letter by letter (later letters lag more, so it wiggles like a
// snake). Purely decorative: hidden from screen readers, and turned off on
// touch screens and for people who prefer reduced motion.

import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";

type FollowTextProps = {
  text: string;
  children: ReactNode;
  className?: string;
};

export function FollowText({ text, children, className }: FollowTextProps) {
  const areaRef = useRef<HTMLDivElement>(null);
  const letterRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const letters = Array.from(text);

  useEffect(() => {
    const area = areaRef.current;
    if (!area) return;

    const hasMouse = window.matchMedia("(pointer: fine)").matches;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!hasMouse || reduceMotion) return;

    const spans = letterRefs.current.filter((el): el is HTMLSpanElement => el !== null);

    // Where each letter sits (relative to the first) once the cursor stops,
    // so the phrase reads normally at rest.
    const restOffsets: number[] = [];
    let offset = 0;
    for (const span of spans) {
      restOffsets.push(offset);
      offset += span.offsetWidth;
    }

    const positions = spans.map(() => ({ x: 0, y: 0 }));
    const cursor = { x: 0, y: 0 };
    let frame = 0;

    function animate() {
      let stillMoving = false;
      spans.forEach((span, i) => {
        const goalX = cursor.x + 18 + restOffsets[i];
        const goalY = cursor.y + 18;
        const ease = Math.max(0.1, 0.4 - i * 0.025); // later letters are lazier
        const pos = positions[i];
        pos.x += (goalX - pos.x) * ease;
        pos.y += (goalY - pos.y) * ease;
        span.style.transform = `translate(${pos.x}px, ${pos.y}px)`;
        if (Math.abs(goalX - pos.x) > 0.3 || Math.abs(goalY - pos.y) > 0.3) stillMoving = true;
      });
      // Stop the loop once everything has settled: no work while idle.
      frame = stillMoving ? requestAnimationFrame(animate) : 0;
    }

    function updateCursor(event: PointerEvent) {
      const rect = area!.getBoundingClientRect();
      cursor.x = event.clientX - rect.left;
      cursor.y = event.clientY - rect.top;
      if (!frame) frame = requestAnimationFrame(animate);
    }

    function handleEnter(event: PointerEvent) {
      updateCursor(event);
      // Start every letter at the cursor so they don't fly in from a corner.
      positions.forEach((pos) => {
        pos.x = cursor.x + 18;
        pos.y = cursor.y + 18;
      });
      area!.dataset.following = "true";
    }

    function handleLeave() {
      area!.dataset.following = "false";
    }

    area.addEventListener("pointerenter", handleEnter);
    area.addEventListener("pointermove", updateCursor);
    area.addEventListener("pointerleave", handleLeave);
    return () => {
      area.removeEventListener("pointerenter", handleEnter);
      area.removeEventListener("pointermove", updateCursor);
      area.removeEventListener("pointerleave", handleLeave);
      cancelAnimationFrame(frame);
    };
  }, [text]);

  return (
    <div ref={areaRef} className={cn("relative", className)} data-following="false">
      {children}
      <span className="follow-text" aria-hidden="true">
        {letters.map((letter, i) => (
          <span
            key={i}
            ref={(el) => {
              letterRefs.current[i] = el;
            }}
            className="follow-letter"
          >
            {letter === " " ? " " : letter}
          </span>
        ))}
      </span>
    </div>
  );
}
