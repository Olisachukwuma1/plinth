export function AuthCard({ title, description, children, footer }: {
  title: string;
  description: string;
  children: React.ReactNode;
  footer: React.ReactNode;
}) {
  return (
    <section className="mx-auto max-w-sm px-(--space-gutter) py-16">
      <h1 className="text-3xl font-semibold">{title}</h1>
      <p className="text-muted-foreground mt-2 text-sm">{description}</p>
      <div className="mt-8">{children}</div>
      <p className="text-muted-foreground mt-6 text-center text-sm">{footer}</p>
    </section>
  );
}
