"use client";

// ERROR: a special file. If a page below the root layout throws while
// rendering, Next.js shows this instead of a blank screen; the header and
// footer still work. Error boundaries must be CLIENT COMPONENTS, because
// "Try again" (retry) runs in the browser.
//
// The meme is described in code (starterMeme), not loaded from the database,
// because the database might be the thing that broke.

import Link from "next/link";
import { useEffect } from "react";
import { Meme } from "@/components/meme";
import { starterMeme } from "@/components/starter-meme";
import { Button, buttonVariants } from "@/components/ui/button";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    // Shows in the browser console. In production the message is hidden from
    // visitors; the full error is in the server logs.
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto max-w-xl space-y-6 text-center">
      <Meme
        template={starterMeme("server-fire", "")}
        captions={{ top: "something broke", bottom: "it's fine. everything is fine." }}
        alt="A cartoon server rack on fire. Top text: something broke. Bottom text: it's fine. everything is fine."
        priority
      />
      <h1 className="font-heading text-3xl font-extrabold">Something went wrong</h1>
      <p className="text-muted-foreground">That&apos;s on us, not you. Try again, and if it keeps happening, come back in a bit.</p>
      <div className="flex flex-wrap justify-center gap-3">
        {/* retry() loads this part of the page again from the server. */}
        <Button size="lg" className="rounded-xl" onClick={() => retry()}>
          Try again
        </Button>
        <Link href="/" className={buttonVariants({ variant: "outline", size: "lg", className: "rounded-xl" })}>
          Go home
        </Link>
      </div>
    </div>
  );
}
