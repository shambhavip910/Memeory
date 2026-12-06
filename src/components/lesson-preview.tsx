import { Meme } from "@/components/meme";
import type { LessonVersionContent, MemeTemplate } from "@/db/schema";

// A simple, all-on-one-page view of a lesson's content, used by admins to
// PREVIEW an edit or an old version before publishing it.
// No "use client" and no hooks: works on the server and inside the editor.
export function LessonPreview({
  content,
  templates,
}: {
  content: LessonVersionContent;
  templates: Record<string, MemeTemplate>;
}) {
  return (
    <article className="space-y-6">
      <header className="space-y-2">
        <p className="text-sm font-medium text-primary">{content.category}</p>
        <h2 className="text-3xl font-extrabold">{content.title || "(no title)"}</h2>
        <p className="text-lg text-muted-foreground">
          <strong className="text-foreground">TL;DR:</strong> {content.tldr}
        </p>
      </header>
      <section>
        <h3 className="font-bold">🧸 Explain like I&apos;m 5</h3>
        <p className="mt-1">{content.eli5}</p>
      </section>
      {content.sections.map((section, index) => {
        const template = templates[section.meme.templateId];
        return (
          <section key={index} className="grid items-center gap-4 rounded-2xl border p-4 md:grid-cols-2">
            <div>
              <p className="text-sm font-semibold text-primary">Part {index + 1}</p>
              <h3 className="text-xl font-bold">{section.heading}</h3>
              <p className="mt-1">{section.body}</p>
            </div>
            {template ? (
              <Meme template={template} captions={section.meme.captions} alt={section.meme.alt} />
            ) : (
              <p className="text-sm text-destructive">Unknown meme template “{section.meme.templateId}”</p>
            )}
          </section>
        );
      })}
      <section>
        <h3 className="font-bold">🌍 In the real world</h3>
        <p className="mt-1">{content.example}</p>
      </section>
      <section>
        <h3 className="font-bold">📚 Key terms</h3>
        <ul className="mt-1 list-disc pl-5">
          {content.keyTerms.map((keyTerm, index) => (
            <li key={index}>
              <strong>{keyTerm.term}</strong>: {keyTerm.meaning}
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h3 className="font-bold">🎯 Takeaways</h3>
        <ol className="mt-1 list-decimal pl-5">
          {content.takeaways.map((takeaway, index) => (
            <li key={index}>{takeaway}</li>
          ))}
        </ol>
      </section>
      {content.relatedSlugs.length > 0 && (
        <p className="text-sm text-muted-foreground">Related: {content.relatedSlugs.join(", ")}</p>
      )}
    </article>
  );
}
