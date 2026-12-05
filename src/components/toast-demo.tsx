"use client";

// CLIENT COMPONENT: needs onClick. Temporary: proves sonner toasts work.
// Milestone 5 replaces the home page, and this file goes with it.

import { toast } from "sonner";
import { Button } from "@/components/ui/button";

export function ToastDemo() {
  return (
    <Button
      className="h-11 rounded-xl px-5 text-base"
      onClick={() =>
        toast("Toasts work! 🍞", {
          description: "In Milestone 8 this is where your daily “Did you know?” fact pops up.",
        })
      }
    >
      Test a toast
    </Button>
  );
}
