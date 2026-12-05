import type { Metadata } from "next";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/session";
import { MemeForm } from "../meme-form";

export const metadata: Metadata = { title: "Add a meme" };

export default function NewMemePage() {
  return (
    <div className="space-y-6">
      <h1 className="text-4xl font-extrabold">Add a meme</h1>
      <Suspense fallback={<p className="text-muted-foreground">Loading…</p>}>
        <AdminOnlyForm />
      </Suspense>
    </div>
  );
}

async function AdminOnlyForm() {
  await requireAdmin();
  return <MemeForm />;
}
