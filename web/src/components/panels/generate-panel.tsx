import { useState } from "react";
import { Download, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { ModelSearchPicker } from "@/components/model-search-picker";
import { HFOptionsFields } from "@/components/hf-options";
import type { useHFOptions } from "@/hooks/use-hf-options";
import { OutputOptions } from "@/components/output-options";
import { DEFAULT_OUTPUT } from "@/lib/output";
import { BOMPreview, ErrorBox, HF_HINT, NeedsInput, StaleNote } from "@/components/bom-preview";
import { CliCommand } from "@/components/cli-command";
import { generateCmd } from "@/lib/cli";
import { CheckboxField } from "@/components/checkbox-field";
import { StatusIcon } from "@/components/status-icon";
import { useRun } from "@/hooks/use-run";
import { engine } from "@/engine/client";
import { downloadFiles } from "@/lib/files";
import type { BOMFile, GenerateResult, Progress } from "@/lib/types";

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

/** The tools a generated AIBOM can be sent to (tab value, button label). */
const SEND_TO = [
  ["completeness", "Completeness"],
  ["validate", "Validate"],
  ["vuln-scan", "Scan"],
  ["merge-aiboms", "Merge"],
] as const;

const EXAMPLE_IDS = ["google-bert/bert-base-uncased", "openai-community/gpt2@main"];

export function GeneratePanel({
  hf,
  onSend,
}: {
  hf: ReturnType<typeof useHFOptions>;
  onSend: (tab: string, bom: BOMFile) => void;
}) {
  const [modelIds, setModelIds] = useState<string[]>([]);
  const [securityScan, setSecurityScan] = useState(true);
  const [output, setOutput] = useState(DEFAULT_OUTPUT);
  const [log, setLog] = useState<Progress[]>([]);
  // Completeness per generated file name, computed locally right after generating.
  const [scores, setScores] = useState<Record<string, number>>({});
  const { data, error, isPending, run, stale } = useRun<GenerateResult>();
  const hfShown = { ...hf.opts, hf_token: undefined }; // the token isn't part of what makes a result stale
  const inputs = JSON.stringify([modelIds, securityScan, output, hfShown]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (modelIds.length === 0) return;
    setLog([]);
    setScores({});
    const res = await run(
      () =>
        engine.generate(
          { ...hf.opts, model_ids: modelIds, no_security_scan: !securityScan, output },
          (p) => setLog((l) => [...l, p]),
        ),
      inputs,
    );
    if (!res) return;
    const entries = await Promise.all(
      res.boms.map(async (b) => {
        try {
          return [b.file.name, (await engine.completeness(b.file.content)).score] as const;
        } catch {
          return null; // a missing score just isn't shown
        }
      }),
    );
    setScores(Object.fromEntries(entries.filter((x) => x !== null)));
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
          Search the Hugging Face Hub or type a model ID directly. Pin a branch, tag or commit with{" "}
          <code className="font-mono">@revision</code>.
        </p>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          <span>Try:</span>
          {EXAMPLE_IDS.map((id) => (
            <Button
              key={id}
              type="button"
              variant="link"
              size="xs"
              className="h-auto px-0 font-mono"
              disabled={modelIds.includes(id)}
              onClick={() => setModelIds([...modelIds, id])}
            >
              {id}
            </Button>
          ))}
        </div>
        <ModelSearchPicker selectedIds={modelIds} onChange={setModelIds} baseUrl={hf.opts.hf_base_url} />
      </div>

      <Separator />

      <HFOptionsFields id="gen" hf={hf} />

      <OutputOptions
        id="gen"
        value={output}
        onChange={setOutput}
        note={securityScan ? "with security scan data" : "no security scan data"}
      >
        <CheckboxField checked={securityScan} onChange={setSecurityScan}>
          Include Hugging Face security scan data (ProtectAI, ClamAV, pickle imports, VirusTotal, JFrog)
        </CheckboxField>
      </OutputOptions>

      <Button type="submit" disabled={isPending || modelIds.length === 0} className="w-full">
        {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
        {isPending
          ? "Generating"
          : modelIds.length > 0
            ? `Generate ${modelIds.length} AIBOM${modelIds.length !== 1 ? "s" : ""}`
            : "Generate AIBOMs"}
      </Button>

      {modelIds.length === 0 && <NeedsInput>Pick at least one model, or try an example above.</NeedsInput>}

      {error && <ErrorBox error={error} hint={HF_HINT} />}

      <p className="sr-only" aria-live="polite">
        {data && `Generated ${data.boms.length} AIBOMs${data.skipped.length ? `, skipped ${data.skipped.length}` : ""}.`}
      </p>

      {isPending && latest.size > 0 && (
        <div className="rounded-md border p-4 space-y-1.5" aria-live="polite">
          {[...latest.values()].map((p) => (
            <div key={p.model_id} className="flex items-center gap-2 text-xs">
              {p.type === "model_complete" && !p.message ? (
                <StatusIcon state="ok" />
              ) : p.type === "error" || p.message.startsWith("model skipped") ? (
                <StatusIcon state="fail" />
              ) : (
                <Loader2 className="h-4 w-4 shrink-0 animate-spin text-muted-foreground" aria-hidden />
              )}
              <span className="font-mono truncate">{p.model_id}</span>
              <span className="text-muted-foreground ml-auto shrink-0">{p.message || STEP[p.type] || p.type}</span>
            </div>
          ))}
        </div>
      )}

      {!isPending && (warnings.length > 0 || (data?.skipped.length ?? 0) > 0) && (
        <div className="flex gap-2 rounded-md bg-muted p-4 text-xs text-foreground">
          <StatusIcon state="warn" />
          <div className="min-w-0 space-y-1">
          {data?.skipped.map((m) => (
            <p key={m.model_ref}>
              <span className="font-medium">Skipped <span className="font-mono">{m.model_ref}</span>:</span> {m.reason}
              {/not found| 40[13]\b/.test(m.reason) && " (the model does not exist, or it is private or gated: add an HF token with access)"}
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
        </div>
      )}

      {data && data.boms.length > 0 && (
        <div className="space-y-3">
          {stale(inputs) && <StaleNote />}
          <div className="flex flex-wrap items-center gap-2">
            <p className="flex items-center gap-2 text-sm font-semibold">
              <StatusIcon state="ok" />
              {data.boms.length} AIBOM{data.boms.length !== 1 ? "s" : ""} generated
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="ml-auto gap-1.5"
              onClick={() => downloadFiles(data.boms.map((b) => b.file), `aiboms_${data.boms.length}.zip`)}
            >
              <Download className="h-4 w-4" aria-hidden />
              {data.boms.length === 1 ? "Download" : "Download all (.zip)"}
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">
            Open an AIBOM in another tool with the buttons next to it, or download it.
          </p>
          <div className="max-h-[36rem] overflow-y-auto space-y-2 pr-1">
            {data.boms.map((b) => (
              <BOMPreview
                key={b.file.name}
                file={b.file}
                title={b.model_ref}
                actions={
                  <>
                    {scores[b.file.name] !== undefined && (
                      <span className="mr-1 text-xs tabular-nums text-muted-foreground">
                        {Math.round(scores[b.file.name] * 100)}% filled
                      </span>
                    )}
                    {SEND_TO.map(([tab, label]) => (
                      <Button
                        key={tab}
                        type="button"
                        variant="outline"
                        size="xs"
                        aria-label={`Open ${b.model_ref} in ${label}`}
                        onClick={() => onSend(tab, b.file)}
                      >
                        {label}
                      </Button>
                    ))}
                  </>
                }
              />
            ))}
          </div>
          <CliCommand command={generateCmd(modelIds, securityScan, output, hf.opts)} />
        </div>
      )}
    </form>
  );
}
