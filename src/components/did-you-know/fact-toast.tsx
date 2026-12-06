"use client";

// CLIENT COMPONENT: pops up the daily "Did you know?" card (a sonner toast).
//
// It needs "use client" because:
//   - "today" means YOUR day, in your time zone, which only the browser knows
//   - logged-out visitors are remembered in localStorage (browser only)
//   - the toast itself is browser UI
//
// Once a day, at most:
//   logged in   -> the server tells us when you last saw one (lastShownAt);
//                  after showing, we call markFactShown() to save it.
//   logged out  -> we save today's date in localStorage instead.

import Link from "next/link";
import { useEffect, useRef } from "react";
import { toast } from "sonner";
import { Meme } from "@/components/meme";
import type { CaptionSlot } from "@/db/schema";
import { markFactShown } from "./actions";

type Props = {
  fact: { id: string; text: string; captions: Record<string, string>; relatedSlug: string | null };
  template: { imageUrl: string; width: number; height: number; altText: string; captionSlots: CaptionSlot[] } | null;
  mode: "account" | "local";
  lastShownAt: string | null; // ISO date, account mode only
};

const STORAGE_KEY = "memeory:fact-day";

// "2026-12-06" in the visitor's own time zone.
function localDay(date: Date) {
  return date.toLocaleDateString("en-CA");
}

export function FactToast({ fact, template, mode, lastShownAt }: Props) {
  // In development React runs effects twice on purpose; this ref makes sure
  // we only ever show one toast per mode.
  const shownFor = useRef<string | null>(null);

  useEffect(() => {
    if (shownFor.current === mode) return;
    const today = localDay(new Date());

    if (mode === "local") {
      if (localStorage.getItem(STORAGE_KEY) === today) return;
      localStorage.setItem(STORAGE_KEY, today);
    } else {
      if (lastShownAt && localDay(new Date(lastShownAt)) === today) return;
      void markFactShown();
    }
    shownFor.current = mode;

    // A small delay so it doesn't fight with the page loading.
    const timer = setTimeout(() => {
      toast.custom((id) => <FactCard id={id} fact={fact} template={template} />, {
        id: "did-you-know",
        duration: 20000,
      });
    }, 1200);
    return () => clearTimeout(timer);
  }, [mode, lastShownAt, fact, template]);

  return null;
}

function FactCard({ id, fact, template }: { id: string | number; fact: Props["fact"]; template: Props["template"] }) {
  return (
    <div className="w-[min(22rem,calc(100vw-2rem))] space-y-3 rounded-2xl border bg-popover p-4 text-popover-foreground shadow-xl">
      <div className="flex items-start justify-between gap-3">
        <p className="font-heading text-lg font-bold">💡 Did you know?</p>
        <button
          type="button"
          onClick={() => toast.dismiss(id)}
          aria-label="Close"
          className="-mt-1 -mr-1 rounded-lg px-2 py-1 text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          ✕
        </button>
      </div>
      {template && <Meme template={template} captions={fact.captions} alt={fact.text} />}
      <p className="text-sm leading-relaxed">{fact.text}</p>
      {fact.relatedSlug && (
        <Link
          href={`/learn/${fact.relatedSlug}`}
          onClick={() => toast.dismiss(id)}
          className="inline-block text-sm font-semibold text-primary hover:underline"
        >
          Learn more →
        </Link>
      )}
    </div>
  );
}
