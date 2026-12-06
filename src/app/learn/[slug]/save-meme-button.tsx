"use client";

// CLIENT COMPONENT: "Save meme" / "Saved ✓" toggle under each lesson meme.
// It calls the Server Action toggleSavedMeme directly (no form needed) and
// flips its label straight away; useTransition gives us a "pending" flag
// while the server works.

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { toggleSavedMeme } from "@/app/workspace/actions";
import { Button } from "@/components/ui/button";

export function SaveMemeButton({
  slug,
  sectionIndex,
  initialSaved,
  loggedIn,
}: {
  slug: string;
  sectionIndex: number;
  initialSaved: boolean;
  loggedIn: boolean;
}) {
  const router = useRouter();
  const [saved, setSaved] = useState(initialSaved);
  const [pending, startTransition] = useTransition();

  function onClick() {
    if (!loggedIn) {
      router.push(`/login?next=${encodeURIComponent(`/learn/${slug}`)}`);
      return;
    }
    startTransition(async () => {
      const result = await toggleSavedMeme(slug, sectionIndex);
      if ("error" in result) {
        toast.error(result.error);
        return;
      }
      setSaved(result.saved);
      toast(result.saved ? "Meme saved to your workspace 😂" : "Meme removed from your workspace");
    });
  }

  return (
    <Button variant="outline" size="sm" onClick={onClick} disabled={pending} aria-pressed={saved}>
      {saved ? "✓ Saved" : "💾 Save meme"}
    </Button>
  );
}
