import { useState } from "react";
import { ChevronDown, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { downloadFile } from "@/lib/files";
import type { BOMFile } from "@/lib/types";

/** Collapsible view of an encoded BOM with a download button; `actions` sit next to it (e.g. "send to another tool"). */
export function BOMPreview({
  file,
  title,
  defaultOpen = false,
  actions,
}: {
  file: BOMFile;
  title?: string;
  defaultOpen?: boolean;
  actions?: React.ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="rounded-md border">
      <div className="flex flex-wrap items-center gap-x-2 pr-3">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          className="flex flex-1 min-w-48 items-center gap-2 px-4 py-3 text-left hover:bg-muted/40 transition-colors rounded-md"
        >
          <span className="font-mono text-sm font-medium flex-1 truncate">{title ?? file.name}</span>
          {title && <span className="hidden sm:inline font-mono text-xs text-muted-foreground truncate">{file.name}</span>}
          <ChevronDown className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform ${open ? "rotate-180" : ""}`} aria-hidden />
        </button>
        {actions && <div className="flex flex-wrap items-center gap-1 pb-3 pl-4 sm:p-0">{actions}</div>}
        <Button type="button" variant="ghost" size="icon" className="h-8 w-8" onClick={() => downloadFile(file)} aria-label={`Download ${file.name}`}>
          <Download className="h-4 w-4" />
        </Button>
      </div>
      {open && (
        <div className="border-t">
          <ScrollArea className="h-72 w-full rounded-b-md bg-muted/40">
            <pre className="p-4 text-xs font-mono whitespace-pre-wrap break-all">{file.content}</pre>
          </ScrollArea>
        </div>
      )}
    </div>
  );
}

/** `hint` tells the user what to try next. */
export function ErrorBox({ error, hint }: { error: string; hint?: string }) {
  return (
    <div role="alert" className="rounded-md bg-destructive/10 px-4 py-3 text-sm text-destructive">
      <p className="whitespace-pre-wrap wrap-break-word">{error}</p>
      {hint && <p className="mt-1 text-xs text-foreground/70">{hint}</p>}
    </div>
  );
}

export const FILE_HINT = "Check that the file is a CycloneDX BOM in JSON or XML, for example one made in the Generate tab.";
export const HF_HINT = "Check the model ID, your network connection, and (for private or gated models) the HF token under Hugging Face settings.";

/** Shown above a result whose inputs have changed since it ran. The button submits the surrounding form. */
export function StaleNote() {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-dashed px-4 py-3 text-xs text-muted-foreground">
      These results are from earlier settings or another file.
      <Button type="submit" variant="outline" size="xs">Run again</Button>
    </div>
  );
}

/** Says why the submit button above is disabled. */
export function NeedsInput({ children }: { children: React.ReactNode }) {
  return <p className="-mt-3 text-center text-xs text-muted-foreground">{children}</p>;
}
