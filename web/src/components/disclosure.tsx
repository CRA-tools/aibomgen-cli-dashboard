import { ChevronRight } from "lucide-react";

/** Collapsed-by-default group; `summary` shows the current values while closed. */
export function Disclosure({ title, summary, children }: { title: string; summary?: string; children: React.ReactNode }) {
  return (
    <details className="group rounded-md border">
      <summary className="flex cursor-pointer list-none items-center gap-2 rounded-md px-4 py-3 text-sm font-medium outline-none hover:bg-muted/40 focus-visible:ring-[3px] focus-visible:ring-ring/50 [&::-webkit-details-marker]:hidden">
        <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-90" aria-hidden />
        <span>{title}</span>
        {summary && <span className="ml-auto truncate text-xs font-normal text-muted-foreground">{summary}</span>}
      </summary>
      <div className="border-t p-4">{children}</div>
    </details>
  );
}
