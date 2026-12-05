import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getMemeTemplate } from "@/lib/memes";
import { requireAdmin } from "@/lib/session";
import { MemeForm } from "../../meme-form";

export const metadata: Metadata = { title: "Edit meme" };

// DYNAMIC ROUTE: [id] in the folder name matches any value, e.g.
// /admin/memes/robot-shrug/edit gives params.id = "robot-shrug".
export default function EditMemePage({ params }: PageProps<"/admin/memes/[id]/edit">) {
  return (
    <div className="space-y-6">
      <h1 className="text-4xl font-extrabold">Edit meme</h1>
      <Suspense fallback={<p className="text-muted-foreground">Loading…</p>}>
        <EditForm params={params} />
      </Suspense>
    </div>
  );
}

async function EditForm({ params }: Pick<PageProps<"/admin/memes/[id]/edit">, "params">) {
  await requireAdmin();
  const { id } = await params;
  const template = await getMemeTemplate(id);
  // notFound() shows the 404 page.
  if (!template) notFound();
  return <MemeForm template={template} />;
}
