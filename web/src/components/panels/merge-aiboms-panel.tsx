import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { CheckboxField } from "@/components/checkbox-field";
import { EXAMPLE_AIBOM, EXAMPLE_SBOM, FilePicker, useFiles } from "@/components/file-picker";
import { CliCommand } from "@/components/cli-command";
import { OutputOptions } from "@/components/output-options";
import { DEFAULT_OUTPUT } from "@/lib/output";
import { BOMPreview, ErrorBox, FILE_HINT, NeedsInput, StaleNote } from "@/components/bom-preview";
import { mergeCmd } from "@/lib/cli";
import { fileKey } from "@/lib/files";
import { useRun } from "@/hooks/use-run";
import { engine } from "@/engine/client";
import { readBOM } from "@/lib/files";
import type { MergeResult } from "@/lib/types";

export function MergeAibomsPanel({ incoming }: { incoming?: File }) {
  const [sbom, setSbom] = useState<File[]>([]);
  const [aiboms, setAiboms] = useFiles(incoming);
  const [dedup, setDedup] = useState(true);
  const [output, setOutput] = useState(DEFAULT_OUTPUT);
  const { data, error, isPending, run, stale } = useRun<MergeResult>();
  const inputs = JSON.stringify([fileKey(sbom), fileKey(aiboms), dedup, output]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!sbom[0] || aiboms.length === 0) return;
    await run(async () =>
      engine.merge({
        sbom: await readBOM(sbom[0]),
        aiboms: await Promise.all(aiboms.map(readBOM)),
        no_deduplicate: !dedup,
        output: { ...output, spec: "" },
      }),
      inputs,
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <FilePicker id="aiboms-sbom" label="Base SBOM file (e.g. from Syft or cyclonedx-gomod)" files={sbom} onChange={setSbom} examples={[EXAMPLE_SBOM]} />
      <FilePicker id="aiboms-aiboms" label="AIBOM files (select multiple)" multiple files={aiboms} onChange={setAiboms} examples={[EXAMPLE_AIBOM]} />

      <Separator />

      <OutputOptions
        id="merge"
        value={output}
        onChange={setOutput}
        noSpec
        note={dedup ? "deduplicated" : "duplicates kept"}
      >
        <CheckboxField checked={dedup} onChange={setDedup}>
          Deduplicate components (the CLI default; untick for{" "}
          <code className="font-mono text-xs">--no-deduplicate</code>)
        </CheckboxField>
      </OutputOptions>

      <Button type="submit" disabled={isPending || !sbom[0] || aiboms.length === 0} className="w-full">
        {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
        {isPending ? "Merging" : "Merge AIBOMs into SBOM"}
      </Button>

      {(!sbom[0] || aiboms.length === 0) && (
        <NeedsInput>Choose {!sbom[0] ? "an SBOM" : ""}{!sbom[0] && aiboms.length === 0 ? " and " : ""}{aiboms.length === 0 ? "at least one AIBOM" : ""}, or try the examples.</NeedsInput>
      )}

      {error && <ErrorBox error={error} hint={FILE_HINT} />}

      <p className="sr-only" aria-live="polite">
        {data && `Merged. ${data.sbom_component_count} SBOM and ${data.aibom_component_count} AIBOM components.`}
      </p>

      {data && (
        <div className="space-y-3">
          {stale(inputs) && <StaleNote />}
          <p className="text-xs text-muted-foreground">
            {[
              `${data.sbom_component_count} SBOM components`,
              `${data.aibom_component_count} AIBOM components`,
              data.model_components.length > 0 && `${data.model_components.length} models`,
              data.dataset_components.length > 0 && `${data.dataset_components.length} datasets`,
              data.duplicates_removed > 0 && `${data.duplicates_removed} duplicates removed`,
              data.vulnerability_count > 0 && `${data.vulnerability_count} vulnerabilities kept`,
            ].filter(Boolean).join(", ")}
          </p>
          <BOMPreview file={data.file} title="Merged BOM" defaultOpen />
          <CliCommand command={mergeCmd(sbom[0]?.name ?? "sbom.cdx.json", aiboms.map((a) => a.name), dedup, output)} />
        </div>
      )}
    </form>
  );
}
