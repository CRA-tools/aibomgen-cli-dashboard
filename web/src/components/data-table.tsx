/** A plain bordered table for text pages. `emphasize` marks one row (by index) in medium weight. */
export function DataTable({
  caption,
  head,
  rows,
  numeric = [],
  emphasize,
}: {
  caption?: string;
  head: string[];
  rows: React.ReactNode[][];
  numeric?: number[];
  emphasize?: number;
}) {
  const align = (i: number) => (numeric.includes(i) ? "text-right tabular-nums" : "text-left");
  return (
    <div className="overflow-x-auto rounded-md border">
      <table className="w-full text-sm">
        {caption && <caption className="sr-only">{caption}</caption>}
        <thead className="bg-muted text-xs text-muted-foreground">
          <tr>
            {head.map((h, i) => (
              <th key={h} scope="col" className={`px-4 py-3 font-medium ${align(i)}`}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, ri) => (
            <tr key={ri} className={`border-t ${ri === emphasize ? "font-medium text-foreground" : "text-muted-foreground"}`}>
              {r.map((c, i) => (
                <td key={i} className={`px-4 py-3 align-top ${align(i)}`}>{c}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
