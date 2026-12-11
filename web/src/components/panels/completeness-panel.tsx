import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { EXAMPLE_AIBOM, EXAMPLE_UNSAFE, FilePicker, useFiles } from "@/components/file-picker";
import { ScoreBar } from "@/components/score-bar";
import { CliCommand } from "@/components/cli-command";
import { ErrorBox, FILE_HINT, NeedsInput, StaleNote } from "@/components/bom-preview";
import { useRun } from "@/hooks/use-run";
import { engine } from "@/engine/client";
import { completenessCmd } from "@/lib/cli";
import { fileKey } from "@/lib/files";
import type { CompletenessResult } from "@/lib/types";
import { Loader2 } from "lucide-react";
import { CheckboxField } from "@/components/checkbox-field";

/** "BOM.metadata.component.modelCard.considerations.useCases" becomes "Use cases". */
function fieldLabel(key: string): string {
  const parts = key.split(".");
  let last = parts.pop() ?? key;
  if (last === "properties") last = parts.pop() ?? last;
  const words = last.replace(/^huggingface:/, "").replace(/:/g, " ").replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

export function CompletenessPanel({ incoming }: { incoming?: File }) {
  const [file, setFile] = useFiles(incoming);
  const [showPaths, setShowPaths] = useState(false);
  const { data, error, isPending, run, stale } = useRun<CompletenessResult>();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (file.length === 0) return;
    await run(async () => engine.completeness(await file[0].text()), fileKey(file));
  }

  const missing = data ? data.missing_required.length + data.missing_optional.length : 0;

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <FilePicker
        id="completeness-bom"
        label="AIBOM file (JSON or XML)"
        files={file}
        onChange={setFile}
        examples={[EXAMPLE_AIBOM, EXAMPLE_UNSAFE]}
      />

      <Button type="submit" disabled={isPending || file.length === 0} className="w-full">
        {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
        {isPending ? "Checking" : "Check completeness"}
      </Button>
      {file.length === 0 && <NeedsInput>Choose an AIBOM file, or try an example, to start.</NeedsInput>}

      {error && <ErrorBox error={error} hint={FILE_HINT} />}

      <p className="sr-only" aria-live="polite">
        {data && `Completeness ${Math.round(data.score * 100)}%. ${data.missing_required.length} required and ${data.missing_optional.length} optional fields missing.`}
      </p>

      {data && (
        <>
          <Separator />
          <div className="space-y-3">
            {stale(fileKey(file)) && <StaleNote />}
            {data.model_id && (
              <p className="text-sm font-medium">
                Model: <span className="font-mono text-muted-foreground">{data.model_id}</span>
              </p>
            )}
            <ScoreBar score={data.score} passed={data.passed} total={data.total} />
            {missing > 0 && (
              <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2">
                <p className="text-xs text-muted-foreground">
                  Required fields are the minimum aibomgen-cli expects: strict validation fails without them. Optional
                  fields add detail. The score counts filled fields; it is not a compliance verdict.
                </p>
                <CheckboxField checked={showPaths} onChange={setShowPaths}>
                  Show BOM field paths
                </CheckboxField>
              </div>
            )}

            {data.missing_required.length > 0 && (
              <FieldList title="Missing required" required fields={data.missing_required} paths={showPaths} />
            )}
            {data.missing_optional.length > 0 && (
              <FieldList title="Missing optional" fields={data.missing_optional} paths={showPaths} />
            )}

            {Object.keys(data.dataset_results).length > 0 && (
              <div className="space-y-3">
                <p className="text-xs font-medium text-muted-foreground">Datasets</p>
                {Object.entries(data.dataset_results).map(([ref, dr]) => (
                  <div key={ref} className="space-y-2 rounded-md bg-muted/50 p-4">
                    <p className="text-xs font-mono text-muted-foreground">{dr.dataset_ref || ref}</p>
                    <ScoreBar score={dr.score} passed={dr.passed} total={dr.total} />
                    {dr.missing_required.length > 0 && (
                      <FieldList title="Missing required" required fields={dr.missing_required} paths={showPaths} />
                    )}
                    {dr.missing_optional.length > 0 && (
                      <FieldList title="Missing optional" fields={dr.missing_optional} paths={showPaths} />
                    )}
                  </div>
                ))}
              </div>
            )}

            <CliCommand command={completenessCmd(file[0]?.name ?? "aibom.cdx.json")} />
          </div>
        </>
      )}
    </form>
  );
}

function FieldList({
  title,
  fields,
  required = false,
  paths,
}: {
  title: string;
  fields: string[];
  required?: boolean;
  paths: boolean;
}) {
  return (
    <div className="space-y-1.5">
      <p className={`text-xs font-medium ${required ? "text-destructive" : "text-muted-foreground"}`}>{title}</p>
      <div className="max-h-32 overflow-y-auto pr-1">
        <div className="flex flex-wrap gap-1.5">
          {fields.map((f) => (
            <Badge key={f} variant="outline" className={paths ? "text-xs font-mono font-normal" : "text-xs font-normal"}>
              {paths ? f : fieldLabel(f)}
            </Badge>
          ))}
        </div>
      </div>
    </div>
  );
}
