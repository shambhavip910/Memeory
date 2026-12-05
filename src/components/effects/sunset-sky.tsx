// SERVER COMPONENT (the default in the App Router: no "use client" at the top).
// It renders plain HTML once and ships zero JavaScript. All the movement comes
// from CSS scroll-driven animations in effects.css: the sky fades from morning
// to golden hour to dusk, and the sun sinks, as you scroll down the page.

export function SunsetSky() {
  return (
    <div className="sky" aria-hidden="true">
      {/* Light mode: three skies stacked on top of each other, faded by scroll */}
      <div className="sky-layer sky-morning" />
      <div className="sky-layer sky-golden" />
      <div className="sky-layer sky-dusk" />
      <div className="sky-sun" />
      {/* Dark mode: a starry night (the Flashlight lights it up) */}
      <div className="sky-layer sky-night" />
    </div>
  );
}
