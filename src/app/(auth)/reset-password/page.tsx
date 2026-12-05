import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { buttonVariants } from "@/components/ui/button";
import { AuthHeading } from "../auth-heading";
import { ResetPasswordForm } from "../forms";

export const metadata: Metadata = { title: "Choose a new password" };

// The reset email links to /api/auth/reset-password/<token>. Better Auth
// checks the token and redirects here with ?token=... (or ?error=INVALID_TOKEN).
export default function ResetPasswordPage({ searchParams }: PageProps<"/reset-password">) {
  return (
    <Suspense fallback={<AuthHeading emoji="⏳" title="Checking your link…" />}>
      <ResetPasswordContent searchParams={searchParams} />
    </Suspense>
  );
}

async function ResetPasswordContent({ searchParams }: Pick<PageProps<"/reset-password">, "searchParams">) {
  const { token, error } = await searchParams;

  if (error || typeof token !== "string") {
    return (
      <>
        <AuthHeading emoji="🫠" title="That link didn't work">
          Reset links last 1 hour and work once. Ask for a new one.
        </AuthHeading>
        <Link
          href="/forgot-password"
          className={buttonVariants({ size: "lg", className: "h-11 w-full rounded-xl text-base" })}
        >
          Send me a new link
        </Link>
      </>
    );
  }

  return (
    <>
      <AuthHeading emoji="🔐" title="Choose a new password" />
      <ResetPasswordForm token={token} />
    </>
  );
}
