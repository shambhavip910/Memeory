import type { Metadata } from "next";
import Link from "next/link";
import { AuthHeading } from "../auth-heading";
import { SignUpForm } from "../forms";

export const metadata: Metadata = { title: "Sign up" };

// A Server Component page that renders a Client Component form.
// Nothing here depends on the request, so the page is pre-built (static).
export default function SignUpPage() {
  return (
    <>
      <AuthHeading emoji="🐣" title="Join Memeory">
        Save notes and memes, and ask for new topics.
      </AuthHeading>
      <SignUpForm />
      <p className="mt-6 text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link href="/login" className="font-medium text-primary hover:underline">
          Log in
        </Link>
      </p>
    </>
  );
}
