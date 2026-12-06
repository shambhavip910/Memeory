import Link from "next/link";

// NESTED LAYOUT: wraps every page under /admin (the root layout still wraps
// this one). Good place for the admin-only navigation.
// It's static (no session read), so it's part of the pre-built shell; each
// admin page checks requireAdmin() itself.
export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="space-y-8">
      <nav aria-label="Admin" className="flex flex-wrap items-center gap-2 text-sm">
        <span className="mr-2 font-heading text-lg font-bold">Admin</span>
        <AdminLink href="/admin">Dashboard</AdminLink>
        <AdminLink href="/admin/feedback">Feedback</AdminLink>
        <AdminLink href="/admin/lessons">Lessons</AdminLink>
        <AdminLink href="/admin/memes">Meme library</AdminLink>
        <AdminLink href="/admin/facts">Facts</AdminLink>
      </nav>
      {children}
    </div>
  );
}

type AdminHref = "/admin" | "/admin/feedback" | "/admin/lessons" | "/admin/memes" | "/admin/facts";

function AdminLink({ href, children }: { href: AdminHref; children: React.ReactNode }) {
  return (
    <Link href={href} className="rounded-lg px-3 py-1.5 font-medium text-muted-foreground hover:bg-muted hover:text-foreground">
      {children}
    </Link>
  );
}
