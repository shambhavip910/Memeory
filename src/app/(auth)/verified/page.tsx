import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { buttonVariants } from "@/components/ui/button";
import { AuthHeading } from "../auth-heading";

export const metadata: Metadata = { title: "Email confirmed" };

// Where the link in the verification email ends up.
// Better Auth checks the token at /api/auth/verify-email, logs the user in,
// then redirects here. If the token was bad it adds ?error=... to the URL.
export default function VerifiedPage({ searchParams }: PageProps<"/verified">) {
  return (
    <Suspense fallback={<AuthHeading emoji="⏳" title="Checking your link…" />}>
      <VerifiedResult searchParams={searchParams} />
    </Suspense>
  );
}

async function VerifiedResult({ searchParams }: Pick<PageProps<"/verified">, "searchParams">) {
  const { error } = await searchParams;

  if (error) {
    return (
      <>
        <AuthHeading emoji="🫠" title="That link didn't work">
          It may have expired (links last 1 hour) or been used already. Log in and we&apos;ll send a
          fresh one.
        </AuthHeading>
        <Link href="/login" className={buttonVariants({ size: "lg", className: "h-11 w-full rounded-xl text-base" })}>
          Go to log in
        </Link>
      </>
    );
  }

  return (
    <>
      <AuthHeading emoji="🎉" title="You're in!">
        Your email is confirmed and you&apos;re logged in.
      </AuthHeading>
      <Link href="/" className={buttonVariants({ size: "lg", className: "h-11 w-full rounded-xl text-base" })}>
        Start learning
      </Link>
    </>
  );
}
