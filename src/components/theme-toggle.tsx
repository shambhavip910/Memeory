"use client";

// CLIENT COMPONENT ("use client"): it needs a click handler and browser APIs,
// so it is sent to the browser as JavaScript. Most other components stay on
// the server and send only HTML.

import { FlashlightIcon, SunIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/hooks/use-theme";

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const nextTheme = theme === "dark" ? "light" : "dark";

  function handleClick(event: React.MouseEvent<HTMLButtonElement>) {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // Older browsers (or people who prefer less motion) just switch instantly.
    if (!document.startViewTransition || reduceMotion) {
      setTheme(nextTheme);
      return;
    }

    // The new theme grows out of the button in a circle, like clicking a
    // flashlight on in a dark room. Uses the browser's View Transitions API.
    const button = event.currentTarget.getBoundingClientRect();
    const x = button.left + button.width / 2;
    const y = button.top + button.height / 2;
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));

    const root = document.documentElement;
    root.classList.add("theme-switching"); // see effects.css, section 5

    const transition = document.startViewTransition(() => setTheme(nextTheme));
    transition.ready.then(() => {
      root.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        { duration: 550, easing: "ease-out", pseudoElement: "::view-transition-new(root)" },
      );
    });
    transition.finished.finally(() => root.classList.remove("theme-switching"));
  }

  const label = theme === "dark" ? "Turn the lights on (light mode)" : "Lights off, flashlight on (dark mode)";

  return (
    <Button variant="ghost" size="icon-lg" onClick={handleClick} aria-label={label} title={label}>
      {theme === "dark" ? <SunIcon /> : <FlashlightIcon />}
    </Button>
  );
}
