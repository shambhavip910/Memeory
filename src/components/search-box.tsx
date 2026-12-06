"use client";

// CLIENT COMPONENT: the search box with live suggestions. It needs
// "use client" because it reacts to every keystroke (useState, useEffect)
// and talks to the server from the browser (fetch).
//
// How it works:
//   1. You type. 200 ms after you stop typing ("debounce"), it asks the
//      Route Handler /api/lessons/suggest?q=... for matching lessons.
//   2. Matches show in a list. The last option is always "Cook a new lesson"
//      when no lesson has exactly that name.
//   3. Arrow keys move through the list, Enter opens, Escape closes.
//
// Without JavaScript it's still a normal form: it goes to /learn/start,
// which redirects to the lesson (or the "cook it" page).

import { useRouter } from "next/navigation";
import { useEffect, useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toSlug } from "@/lib/lessons/slug";
import { cn } from "@/lib/utils";

type Suggestion = { slug: string; title: string; category: string };
type Option = { key: string; href: string; label: string; hint: string };

export function SearchBox({ className }: { className?: string }) {
  const router = useRouter();
  const id = useId();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Suggestion[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1); // highlighted option, -1 = none

  const topic = query.trim();
  const slug = toSlug(topic);

  // Ask the server for suggestions, debounced. The cleanup function cancels
  // the timer (and any request still running) as soon as you type again.
  useEffect(() => {
    if (topic.length < 2) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const response = await fetch(`/api/lessons/suggest?q=${encodeURIComponent(topic)}`, {
          signal: controller.signal,
        });
        if (response.ok) setResults((await response.json()).results);
      } catch {
        // Cancelled because you kept typing, or offline: keep the old list.
      }
    }, 200);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [topic]);

  const matches = topic.length >= 2 ? results : [];
  const options: Option[] = matches.map((lesson) => ({
    key: lesson.slug,
    href: `/learn/${lesson.slug}`,
    label: lesson.title,
    hint: lesson.category,
  }));
  if (slug && !matches.some((lesson) => lesson.slug === slug)) {
    options.push({ key: "new", href: `/learn/${slug}`, label: `Cook a lesson on “${topic}”`, hint: "✨ new" });
  }
  const showList = open && topic.length > 0 && options.length > 0;

  function go(href: string) {
    setOpen(false);
    router.push(href);
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if ((event.key === "ArrowDown" || event.key === "ArrowUp") && options.length > 0) {
      event.preventDefault();
      setOpen(true);
      const step = event.key === "ArrowDown" ? 1 : -1;
      setActive((current) => (current + step + options.length) % options.length);
    } else if (event.key === "Enter" && showList && options[active]) {
      event.preventDefault();
      go(options[active].href);
    } else if (event.key === "Escape") {
      setOpen(false);
      setActive(-1);
    }
  }

  return (
    <form
      action="/learn/start"
      method="get"
      role="search"
      className={cn("relative flex flex-col gap-3 sm:flex-row", className)}
      onSubmit={(event) => {
        // With JavaScript: go straight to the lesson, no extra redirect.
        event.preventDefault();
        if (slug) go(`/learn/${slug}`);
      }}
    >
      <div className="relative flex-1">
        <label htmlFor={`${id}-input`} className="sr-only">
          Search tech topics
        </label>
        {/* ARIA "combobox" pattern: tells screen readers this input has a
            list of suggestions, and which one is highlighted. */}
        <Input
          id={`${id}-input`}
          name="topic"
          type="search"
          required
          maxLength={80}
          autoComplete="off"
          placeholder="Search any tech topic: Docker, JWT, React hooks…"
          className="h-12 rounded-xl bg-background/80 px-4 text-base"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={showList}
          aria-controls={`${id}-list`}
          aria-activedescendant={showList && active >= 0 ? `${id}-option-${active}` : undefined}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setOpen(true);
            setActive(-1);
          }}
          onKeyDown={onKeyDown}
          onFocus={() => setOpen(true)}
          onBlur={() => setOpen(false)}
        />

        <ul
          id={`${id}-list`}
          role="listbox"
          aria-label="Suggestions"
          hidden={!showList}
          className="absolute top-full right-0 left-0 z-30 mt-2 overflow-hidden rounded-2xl border bg-popover py-1 text-popover-foreground shadow-lg"
        >
          {options.map((option, index) => (
            <li
              key={option.key}
              id={`${id}-option-${index}`}
              role="option"
              aria-selected={index === active}
              // mousedown would blur the input (closing the list) before the
              // click lands, so stop that and handle the click ourselves.
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => go(option.href)}
              onMouseEnter={() => setActive(index)}
              className={cn(
                "flex cursor-pointer items-center justify-between gap-3 px-4 py-2.5",
                index === active && "bg-muted",
                option.key === "new" && "font-medium text-primary",
              )}
            >
              <span className="truncate">{option.label}</span>
              <span className="shrink-0 text-xs text-muted-foreground">{option.hint}</span>
            </li>
          ))}
        </ul>
        {/* Read out how many suggestions there are, for screen readers. */}
        <p className="sr-only" aria-live="polite">
          {showList ? `${matches.length} matching lessons` : ""}
        </p>
      </div>

      <Button type="submit" size="lg" className="h-12 rounded-xl px-6 text-base">
        Learn it
      </Button>
    </form>
  );
}
