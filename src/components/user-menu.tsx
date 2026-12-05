import Link from "next/link";
import { logOut } from "@/app/(auth)/actions";
import { Button, buttonVariants } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/session";

// SERVER COMPONENT that reads the session (request-time data), so the header
// wraps it in <Suspense>. The rest of the header is pre-built; this part
// streams in a moment later.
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
      {user.role === "admin" && (
        <Link href="/admin" className={buttonVariants({ variant: "ghost", size: "lg", className: "rounded-xl" })}>
          Admin
        </Link>
      )}
      <span className="hidden max-w-32 truncate px-2 text-sm font-medium text-muted-foreground sm:inline">
        Hi, {user.name}
      </span>
      {/* A form whose action is a Server Action: works even without JavaScript. */}
      <form action={logOut}>
        <Button type="submit" variant="outline" size="lg" className="rounded-xl">
          Log out
        </Button>
      </form>
    </>
  );
}
