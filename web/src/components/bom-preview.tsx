import { useState } from "react";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { downloadFile } from "@/lib/files";
import type { BOMFile } from "@/lib/types";

/** Collapsible view of an encoded BOM with a download button. */
export function BOMPreview({ file, title, defaultOpen = false }: { file: BOMFile; title?: string; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="rounded-md border">
      <div className="flex items-center gap-2 pr-2">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          className="flex flex-1 min-w-0 items-center gap-3 px-3 py-2.5 text-left hover:bg-muted/40 transition-colors rounded-md"
        >
          <span className="font-mono text-sm font-medium flex-1 truncate">{title ?? file.name}</span>
          {title && <span className="hidden sm:inline font-mono text-xs text-muted-foreground truncate">{file.name}</span>}
          <span className="text-xs text-muted-foreground">{open ? "▲" : "▼"}</span>
        </button>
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

export function ErrorBox({ error }: { error: string }) {
  return <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive whitespace-pre-wrap break-words">{error}</p>;
}
