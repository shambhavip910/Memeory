import { LogOutIcon, NotebookPenIcon, ShieldIcon } from "lucide-react";
import Link from "next/link";
import { logOut } from "@/app/(auth)/actions";
import { Button, buttonVariants } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/session";

// SERVER COMPONENT that reads the session (request-time data), so the header
// wraps it in <Suspense>. The rest of the header is pre-built; this part
// streams in a moment later.
//
// On phones the links show only an icon; the words stay for screen readers
// ("sr-only"), and come back on wider screens ("sm:not-sr-only").
const linkClass = buttonVariants({ variant: "ghost", size: "lg", className: "rounded-xl px-2.5 sm:px-3" });

export async function UserMenu() {
  const user = await getCurrentUser();

  if (!user) {
    return (
      <>
        <Link href="/login" className={buttonVariants({ variant: "ghost", size: "lg", className: "rounded-xl" })}>
          Log in
        </Link>
        <Link href="/signup" className={buttonVariants({ size: "lg", className: "rounded-xl px-3.5" })}>
          Sign up
        </Link>
      </>
    );
  }

  return (
    <>
      <Link href="/workspace" className={linkClass}>
        <NotebookPenIcon aria-hidden className="sm:hidden" />
        <span className="sr-only sm:not-sr-only">Workspace</span>
      </Link>
      {user.role === "admin" && (
        <Link href="/admin" className={linkClass}>
          <ShieldIcon aria-hidden className="sm:hidden" />
          <span className="sr-only sm:not-sr-only">Admin</span>
        </Link>
      )}
      <span className="hidden max-w-32 truncate px-2 text-sm font-medium text-muted-foreground lg:inline">
        Hi, {user.name}
      </span>
      {/* A form whose action is a Server Action: works even without JavaScript. */}
      <form action={logOut}>
        <Button type="submit" variant="outline" size="lg" className="rounded-xl px-2.5 sm:px-3">
          <LogOutIcon aria-hidden className="sm:hidden" />
          <span className="sr-only sm:not-sr-only">Log out</span>
        </Button>
      </form>
    </>
  );
}
