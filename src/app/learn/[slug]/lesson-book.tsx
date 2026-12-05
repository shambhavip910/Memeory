"use client";

// CLIENT COMPONENT: the "book flip" for a lesson's sections. It needs
// "use client" because it remembers which page you're on (useState) and
// listens for the arrow keys.
//
// The sections themselves (text + meme) are built on the SERVER and passed
// in as ready-made `children`. So this component only adds the page-turning;
// it doesn't ship the lesson's text or the <Meme /> code a second time.
//
// Every section is always in the HTML (search engines and screen readers see
// all of them); pages you're not on are just hidden.

import { Children, useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function LessonBook({ children }: { children: React.ReactNode }) {
  const pages = Children.toArray(children);
  const [page, setPage] = useState(0);
  const [direction, setDirection] = useState<"next" | "prev" | null>(null);
  const [readAll, setReadAll] = useState(false);

  const last = pages.length - 1;
  function goTo(target: number) {
    if (target < 0 || target > last || target === page) return;
    setDirection(target > page ? "next" : "prev");
    setPage(target);
  }

  // Left/right arrows turn pages while focus is anywhere inside the book.
  function onKeyDown(event: React.KeyboardEvent) {
    if (readAll) return;
    if (event.key === "ArrowRight") goTo(page + 1);
    if (event.key === "ArrowLeft") goTo(page - 1);
  }

  return (
    <section aria-label="Lesson sections" onKeyDown={onKeyDown} className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm font-medium text-muted-foreground" aria-live="polite">
          {readAll ? `All ${pages.length} sections` : `Page ${page + 1} of ${pages.length}`}
        </p>
        <Button variant="outline" size="sm" onClick={() => setReadAll(!readAll)} aria-pressed={readAll}>
          {readAll ? "📖 Flip like a book" : "📜 Show all sections"}
        </Button>
      </div>

      <div className="book-stage space-y-6">
        {pages.map((content, index) => {
          const visible = readAll || index === page;
          return (
            <div
              // The key changes on every turn, so React re-creates the page
              // and the flip animation plays again.
              key={readAll ? `all-${index}` : `${index}-${page}`}
              hidden={!visible}
              className={cn(
                "liquid-glass rounded-3xl p-5 sm:p-8",
                visible && !readAll && direction && `book-flip-${direction}`,
              )}
            >
              {content}
            </div>
          );
        })}
      </div>

      {!readAll && (
        <nav aria-label="Turn pages" className="flex items-center justify-between gap-3">
          <Button variant="outline" onClick={() => goTo(page - 1)} disabled={page === 0}>
            ← Previous
          </Button>
          <div className="flex gap-2">
            {pages.map((_, index) => (
              <button
                key={index}
                type="button"
                onClick={() => goTo(index)}
                aria-label={`Go to page ${index + 1}`}
                aria-current={index === page ? "step" : undefined}
                className={cn(
                  "size-3 rounded-full transition-colors",
                  index === page ? "bg-primary" : "bg-muted-foreground/30 hover:bg-muted-foreground/60",
                )}
              />
            ))}
          </div>
          <Button onClick={() => goTo(page + 1)} disabled={page === last}>
            Next →
          </Button>
        </nav>
      )}
    </section>
  );
}
