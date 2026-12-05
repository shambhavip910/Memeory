import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { safeNextPath } from "@/lib/safe-redirect";
import { AuthHeading } from "../auth-heading";
import { LogInForm } from "../forms";

export const metadata: Metadata = { title: "Log in" };

// searchParams (?next=/admin&reset=1) are only known when a request arrives.
// With Cache Components, the part that reads them goes inside <Suspense>:
// the heading and links are pre-built, the form streams in right after.
export default function LogInPage({ searchParams }: PageProps<"/login">) {
  return (
    <>
      <AuthHeading emoji="👋" title="Welcome back">
        Log in to your Memeory account.
      </AuthHeading>
      <Suspense fallback={<div className="h-64" />}>
        <LogInWithParams searchParams={searchParams} />
      </Suspense>
      <p className="mt-6 text-center text-sm text-muted-foreground">
        New here?{" "}
        <Link href="/signup" className="font-medium text-primary hover:underline">
          Create an account
        </Link>
      </p>
    </>
  );
}

async function LogInWithParams({ searchParams }: Pick<PageProps<"/login">, "searchParams">) {
  const { next, reset } = await searchParams;
  return (
    <>
      {reset === "1" && (
        <p role="status" className="mb-5 rounded-xl bg-primary/10 px-4 py-3 text-sm font-medium text-primary">
          Password changed. Log in with your new one.
        </p>
      )}
      <LogInForm next={safeNextPath(next)} />
    </>
  );
}
