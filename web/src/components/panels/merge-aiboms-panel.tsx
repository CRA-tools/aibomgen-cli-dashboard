import { useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { FilePicker } from "@/components/file-picker";
import { OutputOptions } from "@/components/output-options";
import { DEFAULT_OUTPUT } from "@/lib/output";
import { BOMPreview, ErrorBox } from "@/components/bom-preview";
import { useRun } from "@/hooks/use-run";
import { engine } from "@/engine/client";
import { readBOM } from "@/lib/files";
import type { MergeResult } from "@/lib/types";

export function MergeAibomsPanel() {
  const [sbom, setSbom] = useState<File[]>([]);
  const [aiboms, setAiboms] = useState<File[]>([]);
  const [dedup, setDedup] = useState(true);
  const [output, setOutput] = useState(DEFAULT_OUTPUT);
  const { data, error, isPending, run } = useRun<MergeResult>();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!sbom[0]) { toast.error("Select the SBOM file."); return; }
    if (aiboms.length === 0) { toast.error("Select at least one AIBOM file."); return; }
    const res = await run(async () =>
      engine.merge({
        sbom: await readBOM(sbom[0]),
        aiboms: await Promise.all(aiboms.map(readBOM)),
        no_deduplicate: !dedup,
        output,
      }),
    );
    if (res) toast.success("AIBOMs merged into SBOM.");
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <FilePicker id="aiboms-sbom" label="Base SBOM file (e.g. from Syft or cyclonedx-gomod)" files={sbom} onChange={setSbom} />
      <FilePicker id="aiboms-aiboms" label="AIBOM files (select multiple)" multiple files={aiboms} onChange={setAiboms} />

      <Separator />

      <label className="flex items-center gap-2 text-sm cursor-pointer select-none">
        <input
          type="checkbox"
          checked={dedup}
          onChange={(e) => setDedup(e.target.checked)}
          className="h-4 w-4 rounded border-border"
        />
        Deduplicate components (the CLI default; untick for <code className="font-mono text-xs">--no-deduplicate</code>)
      </label>

      <OutputOptions id="merge" value={output} onChange={setOutput} />

      <Button type="submit" disabled={isPending || !sbom[0] || aiboms.length === 0} className="w-full">
        {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
        {isPending ? "Merging…" : "Merge AIBOMs into SBOM"}
      </Button>

      {data && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline">SBOM components: {data.sbom_component_count}</Badge>
            <Badge variant="outline">AIBOM components: {data.aibom_component_count}</Badge>
            {data.model_components.length > 0 && <Badge variant="secondary">Models: {data.model_components.length}</Badge>}
            {data.dataset_components.length > 0 && <Badge variant="secondary">Datasets: {data.dataset_components.length}</Badge>}
            {data.duplicates_removed > 0 && <Badge variant="secondary">Duplicates removed: {data.duplicates_removed}</Badge>}
            {data.vulnerability_count > 0 && <Badge variant="secondary">Vulnerabilities kept: {data.vulnerability_count}</Badge>}
          </div>
          <BOMPreview file={data.file} title="Merged BOM" defaultOpen />
        </div>
      )}

      {error && <ErrorBox error={error} />}
    </form>
  );
}
