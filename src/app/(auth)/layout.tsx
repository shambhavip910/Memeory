// ROUTE GROUP: a folder in (parentheses) is NOT part of the URL.
// src/app/(auth)/login/page.tsx is just /login. The group lets the auth pages
// share this layout (a centered glass card) without adding "/auth" to URLs.
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-md">
      <div className="liquid-glass rounded-3xl px-6 py-10 sm:px-10">{children}</div>
    </div>
  );
}
