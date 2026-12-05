// Shared title block for the auth pages (a plain Server Component).
export function AuthHeading({ emoji, title, children }: { emoji: string; title: string; children?: React.ReactNode }) {
  return (
    <div className="mb-8 text-center">
      <span aria-hidden="true" className="text-5xl">
        {emoji}
      </span>
      <h1 className="mt-3 text-3xl font-extrabold">{title}</h1>
      {children && <p className="mt-2 text-muted-foreground">{children}</p>}
    </div>
  );
}
