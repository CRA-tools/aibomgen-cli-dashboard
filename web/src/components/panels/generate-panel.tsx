import { useState } from "react";
import { Download, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { ModelSearchPicker } from "@/components/model-search-picker";
import { HFOptionsFields } from "@/components/hf-options";
import { useHFOptions } from "@/hooks/use-hf-options";
import { OutputOptions } from "@/components/output-options";
import { DEFAULT_OUTPUT } from "@/lib/output";
import { BOMPreview, ErrorBox } from "@/components/bom-preview";
import { useRun } from "@/hooks/use-run";
import { engine } from "@/engine/client";
import { downloadFiles } from "@/lib/files";
import type { GenerateResult, Progress } from "@/lib/types";

// Human-readable labels for the generator's progress events.
const STEP: Record<string, string> = {
  fetch_start: "Fetching model metadata",
  fetch_api_complete: "Model API fetched",
  fetch_readme_complete: "Model card fetched",
  fetch_security_scan_complete: "Security scan fetched",
  build_start: "Building AIBOM",
  build_complete: "AIBOM built",
  dataset_start: "Fetching dataset",
  dataset_complete: "Dataset added",
  dataset_error: "Dataset failed",
  model_complete: "Done",
  error: "Failed",
};

export function GeneratePanel() {
  const [modelIds, setModelIds] = useState<string[]>([]);
  const [securityScan, setSecurityScan] = useState(true);
  const [output, setOutput] = useState(DEFAULT_OUTPUT);
  const hf = useHFOptions();
  const [log, setLog] = useState<Progress[]>([]);
  const { data, error, isPending, run } = useRun<GenerateResult>();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLog([]);
    const res = await run(() =>
      engine.generate(
        { ...hf.opts, model_ids: modelIds, no_security_scan: !securityScan, output },
        (p) => setLog((l) => [...l, p]),
      ),
    );
    if (!res) return;
    if (res.boms.length > 0) toast.success(`Generated ${res.boms.length} AIBOM${res.boms.length === 1 ? "" : "s"}.`);
    if (res.skipped.length > 0) toast.warning(`Skipped ${res.skipped.length} model${res.skipped.length === 1 ? "" : "s"}.`);
  }

  // Latest event per model, for a compact live status list.
  const latest = new Map<string, Progress>();
  for (const p of log) if (p.model_id) latest.set(p.model_id, p);
  const warnings = log.filter((p) => p.type === "dataset_error" || p.type === "error");

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="space-y-2">
        <Label>Hugging Face model IDs</Label>
        <p className="text-xs text-muted-foreground">
          Search the Hugging Face Hub or type a model ID directly, e.g.{" "}
          <code className="font-mono">google-bert/bert-base-uncased</code>. Pin a branch, tag or commit with{" "}
          <code className="font-mono">@revision</code>, e.g. <code className="font-mono">openai-community/gpt2@main</code>.
        </p>
        <ModelSearchPicker selectedIds={modelIds} onChange={setModelIds} />
      </div>

      <Separator />

      <HFOptionsFields id="gen" hf={hf} />

      <label className="flex items-center gap-2 text-sm cursor-pointer select-none">
        <input
          type="checkbox"
          checked={securityScan}
          onChange={(e) => setSecurityScan(e.target.checked)}
          className="h-4 w-4 rounded border-border"
        />
        Include Hugging Face security scan data (ProtectAI, ClamAV, pickle imports, VirusTotal, JFrog)
      </label>

      <OutputOptions id="gen" value={output} onChange={setOutput} />

      <Button type="submit" disabled={isPending || modelIds.length === 0} className="w-full">
        {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
        {isPending
          ? "Generating…"
          : modelIds.length > 0
            ? `Generate ${modelIds.length} AIBOM${modelIds.length !== 1 ? "s" : ""}`
            : "Generate AIBOMs"}
      </Button>

      {isPending && latest.size > 0 && (
        <div className="rounded-md border p-3 space-y-1.5" aria-live="polite">
          {[...latest.values()].map((p) => (
            <div key={p.model_id} className="flex items-center gap-2 text-xs">
              {p.type === "model_complete" && !p.message ? (
                <span className="h-2 w-2 rounded-full bg-emerald-500 shrink-0" />
              ) : p.type === "error" || p.message.startsWith("model skipped") ? (
                <span className="h-2 w-2 rounded-full bg-destructive shrink-0" />
              ) : (
                <Loader2 className="h-3 w-3 animate-spin text-muted-foreground shrink-0" />
              )}
              <span className="font-mono truncate">{p.model_id}</span>
              <span className="text-muted-foreground ml-auto shrink-0">{p.message || STEP[p.type] || p.type}</span>
            </div>
          ))}
        </div>
      )}

      {!isPending && (warnings.length > 0 || (data?.skipped.length ?? 0) > 0) && (
        <div className="rounded-md bg-amber-50 p-3 space-y-1 text-xs text-amber-800">
          {data?.skipped.map((m) => (
            <p key={m.model_ref}>
              <span className="font-medium">Skipped <span className="font-mono">{m.model_ref}</span>:</span> {m.reason}
              {/ 40[13]\b/.test(m.reason) && " (the model does not exist, or it is private or gated: add an HF token with access)"}
            </p>
          ))}
          {warnings
            .filter((w) => !data?.skipped.some((m) => m.model_ref === w.model_id))
            .map((w, i) => (
              <p key={i}>
                <span className="font-mono">{w.model_id}</span>: {w.message || w.error}
              </p>
            ))}
        </div>
      )}

      {data && data.boms.length > 0 && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline">
              {data.boms.length} AIBOM{data.boms.length !== 1 ? "s" : ""} generated
            </Badge>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="ml-auto gap-1.5"
              onClick={() => downloadFiles(data.boms.map((b) => b.file), `aiboms_${data.boms.length}.zip`)}
            >
              <Download className="h-4 w-4" />
              {data.boms.length === 1 ? "Download AIBOM" : `Download ${data.boms.length} AIBOMs (.zip)`}
            </Button>
          </div>
          <div className="max-h-[36rem] overflow-y-auto space-y-2 pr-1">
            {data.boms.map((b) => (
              <BOMPreview key={b.file.name} file={b.file} title={b.model_ref} />
            ))}
          </div>
        </div>
      )}

      {error && <ErrorBox error={error} />}
    </form>
  );
}
