import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { cn } from "@/lib/utils";

// Shows markdown ("**bold**", "- lists", "[links](...)") as HTML.
// Safe by default: react-markdown never runs raw HTML from the note, and it
// strips dangerous links like "javascript:...". remark-gfm adds tables,
// ~~strikethrough~~ and task lists.
// No "use client": works in Server Components and inside the editor's
// live preview (a Client Component).
export function Markdown({ children, className }: { children: string; className?: string }) {
  return (
    <div className={cn("markdown", className)}>
      <ReactMarkdown remarkPlugins={[remarkGfm]}>{children}</ReactMarkdown>
    </div>
  );
}
