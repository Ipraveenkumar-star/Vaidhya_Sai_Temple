export function Section({ title, children, id }: { title?: string; children: React.ReactNode; id?: string }) {
  return (
    <section id={id} className="mx-auto max-w-4xl px-4 pt-12" aria-labelledby={id ? `${id}-h` : undefined}>
      {title && <h2 id={id ? `${id}-h` : undefined} className="mb-4 font-display text-2xl font-semibold text-maroon">{title}</h2>}
      {children}
    </section>
  );
}
