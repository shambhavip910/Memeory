import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthHeading } from "../auth-heading";

export const metadata: Metadata = { title: "Check your email" };

// Shown right after signing up.
export default function CheckEmailPage({ searchParams }: PageProps<"/check-email">) {
  return (
    <>
      <AuthHeading emoji="📬" title="Check your inbox" />
      <p className="text-center text-muted-foreground">
        We sent a confirmation link to{" "}
        {/* The email comes from the URL, so this bit waits for the request. */}
        <Suspense fallback="your email">
          <EmailAddress searchParams={searchParams} />
        </Suspense>
        . Click it to finish signing up. The link works for 1 hour.
      </p>
      {process.env.NODE_ENV === "development" && (
        <p className="mt-6 rounded-xl bg-secondary px-4 py-3 text-center text-sm">
          Local dev: emails land in Mailpit at{" "}
          <a href="http://localhost:8025" className="font-medium text-primary hover:underline">
            localhost:8025
          </a>
        </p>
      )}
      <p className="mt-6 text-center text-sm text-muted-foreground">
        No email after a few minutes? Check spam, or{" "}
        <Link href="/login" className="font-medium text-primary hover:underline">
          try logging in
        </Link>{" "}
        to get a fresh link.
      </p>
    </>
  );
}

async function EmailAddress({ searchParams }: Pick<PageProps<"/check-email">, "searchParams">) {
  const { email } = await searchParams;
  return <strong className="text-foreground">{typeof email === "string" ? email : "your email"}</strong>;
}
