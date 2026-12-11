import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { FileText, Upload, X } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

/** A bundled sample file under public/examples, so visitors can try a tool without their own BOM. */
export interface Example { label: string; url: string }

export const EXAMPLE_AIBOM: Example = { label: "Example AIBOM", url: "./examples/bert-base-uncased.aibom.cdx.json" };
/** ykilcher/totally-harmless-model: a demo model every Hub scanner rates critical, so strict validation fails. */
export const EXAMPLE_UNSAFE: Example = { label: "Unsafe example", url: "./examples/totally-harmless-model.unsafe.aibom.cdx.json" };
export const EXAMPLE_SBOM: Example = { label: "Example SBOM", url: "./examples/test-app.sbom.cdx.json" };

/** File state for a picker that can also be filled from another tab (a new `incoming` replaces the files). */
export function useFiles(incoming?: File) {
  const [files, setFiles] = useState<File[]>(incoming ? [incoming] : []);
  const [seen, setSeen] = useState(incoming);
  if (incoming !== seen) {
    setSeen(incoming);
    if (incoming) setFiles([incoming]);
  }
  return [files, setFiles] as const;
}

interface FilePickerProps {
  id: string;
  label: string;
  accept?: string;
  multiple?: boolean;
  files: File[];
  onChange: (files: File[]) => void;
  examples?: Example[];
  className?: string;
}

export function FilePicker({
  id,
  label,
  accept = ".json,.xml",
  multiple = false,
  files,
  onChange,
  examples = [],
  className,
}: FilePickerProps) {
  const [dragging, setDragging] = useState(false);

  function take(list: FileList | null) {
    if (!list || list.length === 0) return;
    onChange(multiple ? Array.from(list) : [list[0]]);
  }

  async function loadExample(example: Example) {
    try {
      const res = await fetch(example.url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const file = new File([await res.blob()], example.url.split("/").pop()!);
      onChange(multiple ? [...files, file] : [file]);
    } catch (e) {
      toast.error(`Could not load the example file (${e instanceof Error ? e.message : e}).`);
    }
  }

  return (
    <div className={cn("space-y-2", className)}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <Label htmlFor={id}>{label}</Label>
        {examples.length > 0 && (
          <div className="flex flex-wrap items-center gap-x-3 text-xs text-muted-foreground">
            <span>Try:</span>
            {examples.map((ex) => (
              <Button key={ex.url} type="button" variant="link" size="xs" className="h-auto px-0" onClick={() => loadExample(ex)}>
                <FileText aria-hidden />
                {ex.label}
              </Button>
            ))}
          </div>
        )}
      </div>
      {/* The real input stays focusable (sr-only, not display:none) so keyboard and screen-reader users can reach it. */}
      <input
        id={id}
        type="file"
        accept={accept}
        multiple={multiple}
        className="peer sr-only"
        onChange={(e) => {
          take(e.target.files);
          e.target.value = ""; // so the same file can be picked again
        }}
      />
      <label
        htmlFor={id}
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => { e.preventDefault(); setDragging(false); take(e.dataTransfer.files); }}
        className={cn(
          "flex min-h-16 cursor-pointer flex-col items-center justify-center gap-1 rounded-md border border-dashed px-4 py-3 text-sm text-muted-foreground transition-colors hover:border-primary hover:bg-muted/40",
          "peer-focus-visible:border-ring peer-focus-visible:ring-[3px] peer-focus-visible:ring-ring/50",
          files.length > 0 && "border-primary/50 bg-muted/20",
          dragging && "border-primary bg-accent",
        )}
      >
        <Upload className="h-4 w-4" aria-hidden />
        <span>
          {files.length === 0 ? "Drop a file here or click to choose" : "Drop or click to change"}
        </span>
        {files.length > 0 && (
          <span className="font-medium text-foreground">
            {files.length === 1 ? files[0].name : `${files.length} files selected`}
          </span>
        )}
      </label>
      {files.length > 1 && (
        <ul className="space-y-1">
          {files.map((f, i) => (
            <li key={i} className="flex items-center justify-between rounded-md bg-muted/40 px-4 py-3 text-xs">
              <span className="truncate">{f.name}</span>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-5 w-5 shrink-0"
                aria-label={`Remove ${f.name}`}
                onClick={() => onChange(files.filter((_, j) => j !== i))}
              >
                <X className="h-3 w-3" />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
