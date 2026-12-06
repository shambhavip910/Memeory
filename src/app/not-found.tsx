import Link from "next/link";
import { Meme } from "@/components/meme";
import { starterMeme } from "@/components/starter-meme";
import { buttonVariants } from "@/components/ui/button";

// NOT FOUND: a special file. Next.js shows it for URLs that match no page,
// and whenever a page calls notFound() (e.g. an unknown lesson or category).
// It renders inside the root layout, so the header and footer stay.
export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl space-y-6 text-center">
      <Meme
        template={starterMeme("robot-shrug", "")}
        captions={{ top: "404: page not found", bottom: "it's not a bug, it's missing" }}
        alt="A cartoon robot shrugging. Top text: 404: page not found. Bottom text: it's not a bug, it's missing."
        priority
      />
      <h1 className="font-heading text-3xl font-extrabold">This page doesn&apos;t exist</h1>
      <p className="text-muted-foreground">The link may be old, or the address has a typo. Try searching for a topic instead.</p>
      <div className="flex flex-wrap justify-center gap-3">
        <Link href="/" className={buttonVariants({ size: "lg", className: "rounded-xl" })}>
          Go home
        </Link>
        <Link href="/browse" className={buttonVariants({ variant: "outline", size: "lg", className: "rounded-xl" })}>
          Browse lessons
        </Link>
      </div>
    </div>
  );
}
