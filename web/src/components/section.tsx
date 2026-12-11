/** A titled block of a text page (CI, FAQ). */
export function Section({ id, title, intro, children }: { id?: string; title: string; intro?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="space-y-3">
      <h2 id={id} className="text-lg font-semibold tracking-tight">{title}</h2>
      {intro && <div className="space-y-2 text-sm text-muted-foreground">{intro}</div>}
      {children}
    </section>
  );
}
