import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Meme } from "@/components/meme";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getMemeTemplatesForLessons } from "@/lib/memes";
import { requireUser } from "@/lib/session";
import { cn } from "@/lib/utils";
import { getNotes, getNoteTags, getSavedMemes } from "@/lib/workspace";
import { unsaveMeme } from "./actions";

export const metadata: Metadata = { title: "My workspace", robots: { index: false } };

// /workspace: your private notes and saved memes.
// Everything here depends on WHO is looking (the login cookie) and on the
// URL's ?tab=, ?q= and ?tag=, so it's all request-time data inside <Suspense>.
export default function WorkspacePage({ searchParams }: PageProps<"/workspace">) {
  return (
    <div className="space-y-8">
      <h1 className="text-4xl font-extrabold sm:text-5xl">My workspace</h1>
      <Suspense fallback={<WorkspaceSkeleton />}>
        <Workspace searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Workspace({ searchParams }: Pick<PageProps<"/workspace">, "searchParams">) {
  const user = await requireUser("/workspace");
  const params = await searchParams;
  const tab = params.tab === "memes" ? "memes" : "notes";
  const flash = params.saved ? "Note saved." : params.deleted ? "Note deleted." : null;

  return (
    <>
      {flash && (
        <p role="status" className="rounded-xl bg-primary/10 px-4 py-3 text-sm font-medium text-primary">
          {flash}
        </p>
      )}
      <nav aria-label="Workspace" className="flex gap-2">
        <TabLink href="/workspace" active={tab === "notes"}>
          📝 Notes
        </TabLink>
        <TabLink href="/workspace?tab=memes" active={tab === "memes"}>
          😂 Saved memes
        </TabLink>
      </nav>
      {tab === "notes" ? (
        <NotesTab
          userId={user.id}
          search={typeof params.q === "string" ? params.q.slice(0, 100) : ""}
          tag={typeof params.tag === "string" ? params.tag : ""}
        />
      ) : (
        <MemesTab userId={user.id} />
      )}
    </>
  );
}

function TabLink({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn("rounded-xl px-4 py-2 font-medium", active ? "bg-primary-strong text-primary-foreground" : "liquid-glass hover:text-primary")}
    >
      {children}
    </Link>
  );
}

async function NotesTab({ userId, search, tag }: { userId: string; search: string; tag: string }) {
  const [notes, tags, templates] = await Promise.all([
    getNotes(userId, { search, tag }),
    getNoteTags(userId),
    getMemeTemplatesForLessons(),
  ]);
  const filtering = Boolean(search || tag);

  return (
    <section aria-label="Notes" className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row">
        {/* A plain GET form: searching just changes the URL (?q=...). */}
        <form action="/workspace" role="search" className="flex flex-1 gap-2">
          {tag && <input type="hidden" name="tag" value={tag} />}
          <label htmlFor="note-search" className="sr-only">
            Search notes
          </label>
          <Input id="note-search" name="q" type="search" defaultValue={search} placeholder="Search your notes…" className="h-11 rounded-xl" />
          <button type="submit" className={buttonVariants({ variant: "outline", size: "lg", className: "h-11 rounded-xl" })}>
            Search
          </button>
        </form>
        <Link href="/workspace/notes/new" className={buttonVariants({ size: "lg", className: "h-11 rounded-xl px-5" })}>
          + New note
        </Link>
      </div>

      {tags.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="text-muted-foreground">Tags:</span>
          {tags.map((name) => (
            <Link
              key={name}
              href={name === tag ? "/workspace" : `/workspace?tag=${encodeURIComponent(name)}`}
              aria-current={name === tag ? "true" : undefined}
              className={cn("rounded-full border px-3 py-1", name === tag ? "border-primary bg-primary/10 text-primary" : "hover:border-primary")}
            >
              #{name}
            </Link>
          ))}
          {filtering && (
            <Link href="/workspace" className="font-medium text-primary hover:underline">
              Clear filters
            </Link>
          )}
        </div>
      )}

      {notes.length === 0 ? (
        <EmptyState
          template={templates["robot-shrug"]}
          captions={filtering ? { top: "Searched my notes", bottom: "Found nothing" } : { top: "My notes", bottom: "Empty, for now" }}
          text={
            filtering
              ? "No notes match. Try another word or clear the filters."
              : "No notes yet. Write one, or press “Save to workspace” on any lesson."
          }
        />
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {notes.map((note) => (
            <li key={note.id}>
              <Link href={`/workspace/notes/${note.id}`} className="liquid-glass block h-full rounded-3xl p-5 hover:text-primary">
                <h2 className="text-lg font-bold">{note.title}</h2>
                <p className="mt-1 line-clamp-3 text-sm text-muted-foreground">{plainText(note.content) || "Empty note"}</p>
                <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                  {note.lessonSlug && <Badge variant="secondary">📖 lesson</Badge>}
                  {note.tags.map((name) => (
                    <Badge key={name} variant="outline">
                      #{name}
                    </Badge>
                  ))}
                  <span className="ml-auto">{note.updatedAt.toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

async function MemesTab({ userId }: { userId: string }) {
  const [saved, templates] = await Promise.all([getSavedMemes(userId), getMemeTemplatesForLessons()]);

  if (saved.length === 0) {
    return (
      <EmptyState
        template={templates["lightbulb-moment"]}
        captions={{ top: "Saved memes", bottom: "None yet" }}
        text="Press “Save meme” under any meme in a lesson and it shows up here."
      />
    );
  }

  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {saved.map((item) => {
        const template = templates[item.meme.templateId];
        return (
          <li key={`${item.lessonSlug}-${item.sectionIndex}`} className="liquid-glass space-y-3 rounded-3xl p-3">
            {template && <Meme template={template} captions={item.meme.captions} alt={item.meme.alt} />}
            <div className="flex items-start justify-between gap-2 px-1">
              <Link href={`/learn/${item.lessonSlug}`} className="text-sm font-medium hover:text-primary">
                {item.lessonTitle}
                <span className="block text-muted-foreground">{item.heading}</span>
              </Link>
              <form action={unsaveMeme}>
                <input type="hidden" name="slug" value={item.lessonSlug} />
                <input type="hidden" name="section" value={item.sectionIndex} />
                <button type="submit" className="rounded-lg px-2 py-1 text-sm text-muted-foreground hover:bg-muted hover:text-foreground">
                  Remove
                </button>
              </form>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function EmptyState({
  template,
  captions,
  text,
}: {
  template: React.ComponentProps<typeof Meme>["template"] | undefined;
  captions: Record<string, string>;
  text: string;
}) {
  return (
    <div className="mx-auto max-w-sm space-y-4 py-6 text-center">
      {template && <Meme template={template} captions={captions} alt={`A meme: ${Object.values(captions).join(", ")}.`} />}
      <p className="text-lg">{text}</p>
    </div>
  );
}

function WorkspaceSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true">
      <p className="sr-only">Loading your workspace…</p>
      <div className="h-10 w-64 animate-pulse rounded-xl bg-muted" />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="h-32 animate-pulse rounded-3xl bg-muted" />
        <div className="h-32 animate-pulse rounded-3xl bg-muted" />
      </div>
    </div>
  );
}

// Markdown -> rough plain text for the note previews in the list.
function plainText(markdown: string) {
  return markdown
    .replace(/[#*_>`~-]+/g, " ")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}
