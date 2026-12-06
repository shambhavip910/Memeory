import { CompassIcon } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { ThemeToggle } from "@/components/theme-toggle";
import { UserMenu } from "@/components/user-menu";

// SERVER COMPONENT (no "use client"): rendered to HTML on the server.
// It can still contain a Client Component (ThemeToggle): only that small
// button's JavaScript gets sent to the browser.
export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 w-full px-3 pt-3">
      <nav
        aria-label="Main"
        className="liquid-glass mx-auto flex max-w-5xl items-center justify-between gap-2 rounded-2xl py-2 pr-2 pl-4"
      >
        {/* <Link> navigates without a full page reload and prefetches the page. */}
        <Link href="/" className="rounded-md font-heading text-2xl font-extrabold tracking-tight">
          <span className="text-primary">Meme</span>ory
        </Link>

        <div className="flex items-center gap-0.5 sm:gap-1">
          <Link
            href="/browse"
            className="flex items-center rounded-lg px-2.5 py-2 text-sm font-medium hover:bg-muted hover:text-foreground sm:px-3"
          >
            {/* Phones: just the icon (the word stays for screen readers). */}
            <CompassIcon aria-hidden className="size-4 sm:hidden" />
            <span className="sr-only sm:not-sr-only">Browse</span>
          </Link>
          {/* The user menu reads the login cookie, so it streams in. The
              fallback keeps the space so the header doesn't jump. */}
          <Suspense fallback={<div className="h-9 w-20 sm:w-36" />}>
            <UserMenu />
          </Suspense>
          <ThemeToggle />
        </div>
      </nav>
    </header>
  );
}
