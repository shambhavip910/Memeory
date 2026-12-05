import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Meme } from "@/components/meme";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { getAllMemeTemplates } from "@/lib/memes";
import { requireAdmin } from "@/lib/session";
import { storageMode } from "@/lib/storage";
import { setMemeActive } from "./actions";

export const metadata: Metadata = { title: "Meme library" };

export default function MemeLibraryPage({ searchParams }: PageProps<"/admin/memes">) {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-extrabold">Meme library</h1>
          <p className="mt-1 text-muted-foreground">
            The AI picks from the active ones. Captions are drawn on top, so templates stay blank.
          </p>
        </div>
        <Link href="/admin/memes/new" className={buttonVariants({ size: "lg", className: "h-11 rounded-xl px-5 text-base" })}>
          Add a meme
        </Link>
      </div>
      {/* The session and ?saved= are request-time data, so they stream in. */}
      <Suspense fallback={<p className="text-muted-foreground">Loading the library…</p>}>
        <MemeLibrary searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function MemeLibrary({ searchParams }: Pick<PageProps<"/admin/memes">, "searchParams">) {
  await requireAdmin();
  const [{ saved }, templates] = await Promise.all([searchParams, getAllMemeTemplates()]);

  return (
    <>
      {typeof saved === "string" && (
        <p role="status" className="rounded-xl bg-primary/10 px-4 py-3 text-sm font-medium text-primary">
          Saved “{saved}”. 🎉
        </p>
      )}

      <p className="text-sm text-muted-foreground">
        {templates.length} templates · uploads go to: <strong>{storageMode}</strong>
      </p>

      {templates.length === 0 ? (
        <div className="liquid-glass rounded-3xl p-10 text-center">
          <p className="text-4xl" aria-hidden="true">🫥</p>
          <p className="mt-3 font-medium">No memes yet.</p>
          <p className="text-muted-foreground">
            Add one, or load the starter cartoons with <code>npm run db:seed</code>.
          </p>
        </div>
      ) : (
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {templates.map((template) => (
            <li key={template.id} className={`liquid-glass flex flex-col rounded-3xl p-4 ${template.active ? "" : "opacity-60"}`}>
              <Meme
                template={template}
                // Show each slot's label as sample text, so you can see the layout.
                captions={Object.fromEntries(template.captionSlots.map((slot) => [slot.id, slot.label]))}
              />
              <div className="mt-4 flex flex-1 flex-col gap-2">
                <div className="flex items-start justify-between gap-2">
                  <h2 className="text-lg font-bold">{template.name}</h2>
                  <Badge variant={template.active ? "default" : "secondary"}>{template.active ? "Active" : "Inactive"}</Badge>
                </div>
                <p className="text-xs text-muted-foreground">
                  <code>{template.id}</code> · {template.kind} · {template.captionSlots.length} caption slot
                  {template.captionSlots.length === 1 ? "" : "s"}
                </p>
                <p className="line-clamp-2 text-sm text-muted-foreground">{template.usageHint}</p>
                {template.tags.length > 0 && (
                  <ul className="flex flex-wrap gap-1" aria-label="Tags">
                    {template.tags.map((tag) => (
                      <li key={tag}>
                        <Badge variant="outline">{tag}</Badge>
                      </li>
                    ))}
                  </ul>
                )}
                <div className="mt-auto flex gap-2 pt-3">
                  <Link
                    href={`/admin/memes/${template.id}/edit`}
                    className={buttonVariants({ variant: "outline", className: "rounded-xl" })}
                  >
                    Edit
                  </Link>
                  {/* A tiny form whose action is a Server Action. */}
                  <form action={setMemeActive}>
                    <input type="hidden" name="id" value={template.id} />
                    <input type="hidden" name="active" value={String(!template.active)} />
                    <Button type="submit" variant="ghost" className="rounded-xl">
                      {template.active ? "Deactivate" : "Activate"}
                    </Button>
                  </form>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
