import { useState } from "react";
import { ChevronDown, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CheckboxField } from "@/components/checkbox-field";
import { StatusIcon } from "@/components/status-icon";
import { Separator } from "@/components/ui/separator";
import { EXAMPLE_AIBOM, EXAMPLE_UNSAFE, FilePicker, useFiles } from "@/components/file-picker";
import { CliCommand } from "@/components/cli-command";
import { HFOptionsFields } from "@/components/hf-options";
import type { useHFOptions } from "@/hooks/use-hf-options";
import { OutputOptions } from "@/components/output-options";
import { DEFAULT_OUTPUT } from "@/lib/output";
import { BOMPreview, ErrorBox, HF_HINT, NeedsInput, StaleNote } from "@/components/bom-preview";
import { vulnScanCmd } from "@/lib/cli";
import { fileKey } from "@/lib/files";
import { useRun } from "@/hooks/use-run";
import { engine } from "@/engine/client";
import type { ComponentScan, Finding, VulnScanResult } from "@/lib/types";

// Severity is text, not a coloured pill: only the two levels that need action stand out.
const severityClass = (severity?: string) =>
  ["critical", "high"].includes(severity?.toLowerCase() ?? "") ? "text-destructive" : "text-muted-foreground";

const SEVERITY_RANK: Record<string, number> = { critical: 0, high: 1, medium: 2, low: 3, info: 4, none: 5 };
const bySeverity = (a: Finding, b: Finding) =>
  (SEVERITY_RANK[a.severity?.toLowerCase()] ?? 6) - (SEVERITY_RANK[b.severity?.toLowerCase()] ?? 6);

function FindingRow({ f }: { f: Finding }) {
  return (
    <div className="flex items-start gap-2 rounded-md border px-4 py-3 text-xs">
      <span className={`w-16 shrink-0 font-medium capitalize ${severityClass(f.severity)}`}>
        {f.severity || "unknown"}
      </span>
      <div className="min-w-0 flex-1">
        {f.source && <span className="font-medium text-muted-foreground mr-1.5">[{f.source}]</span>}
        <span className="font-mono break-all">{f.id}</span>
        {f.description && <p className="mt-0.5 text-muted-foreground leading-snug">{f.description}</p>}
      </div>
    </div>
  );
}

function ComponentCard({ comp }: { comp: ComponentScan }) {
  const [expanded, setExpanded] = useState(false);
  const count = comp.vulnerabilities.length;
  const flagged = comp.files.filter((f) => f.status !== "safe");

  return (
    <div className="rounded-md border">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        aria-expanded={expanded}
        className="flex w-full items-center gap-2 rounded-md px-4 py-3 text-left transition-colors hover:bg-muted/40"
      >
        <StatusIcon state={comp.error ? "warn" : count > 0 ? "fail" : "ok"} />
        <span className="font-mono text-sm font-medium flex-1 truncate">{comp.model_id}</span>
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-xs text-muted-foreground">
            {comp.error ? "Scan error" : count > 0 ? `${count} finding${count !== 1 ? "s" : ""}` : "No findings"}
            <span className="hidden sm:inline">, {comp.files.length} file{comp.files.length !== 1 ? "s" : ""} scanned</span>
          </span>
          <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform ${expanded ? "rotate-180" : ""}`} aria-hidden />
        </div>
      </button>

      {expanded && (
        <div className="space-y-2 border-t p-4">
          {comp.component_ref && <p className="text-xs text-muted-foreground font-mono break-all">ref: {comp.component_ref}</p>}
          {comp.error && (
            <p className="rounded-md bg-muted px-4 py-3 text-xs text-foreground">{comp.error}</p>
          )}
          {count > 0 ? (
            <div className="max-h-64 overflow-y-auto space-y-1.5 pr-1">
              {[...comp.vulnerabilities].sort(bySeverity).map((f, i) => <FindingRow key={i} f={f} />)}
            </div>
          ) : !comp.error ? (
            <p className="text-xs text-muted-foreground">No findings from any scanner.</p>
          ) : null}
          {flagged.length > 0 && (
            <div className="space-y-1">
              <p className="text-xs font-medium text-muted-foreground">Files not marked safe</p>
              <ul className="text-xs font-mono space-y-0.5">
                {flagged.map((f) => (
                  <li key={f.path} className="flex gap-2">
                    <span className="truncate">{f.path}</span>
                    <span className="ml-auto text-muted-foreground shrink-0">{f.status}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function VulnScanPanel({ hf, incoming }: { hf: ReturnType<typeof useHFOptions>; incoming?: File }) {
  const [file, setFile] = useFiles(incoming);
  const [enrich, setEnrich] = useState(false);
  const [output, setOutput] = useState(DEFAULT_OUTPUT);
  const { data, error, isPending, run, stale } = useRun<VulnScanResult>();
  const hfShown = { ...hf.opts, hf_token: undefined }; // the token isn't part of what makes a result stale
  const inputs = JSON.stringify([fileKey(file), enrich, enrich && output, hfShown]);
  const failed = data?.components.filter((c) => c.error).length ?? 0;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (file.length === 0) return;
    await run(
      async () => engine.vulnscan({ ...hf.opts, bom: await file[0].text(), name: file[0].name, enrich, output }),
      inputs,
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <FilePicker
        id="vulnscan-bom"
        label="AIBOM file (JSON or XML)"
        files={file}
        onChange={setFile}
        examples={[EXAMPLE_AIBOM, EXAMPLE_UNSAFE]}
      />

      <Separator />

      <HFOptionsFields id="vs" hf={hf} />

      <CheckboxField checked={enrich} onChange={setEnrich}>
        Write the findings into the BOM as CycloneDX vulnerabilities (download the updated BOM)
      </CheckboxField>

      {enrich && <OutputOptions id="vs" value={output} onChange={setOutput} keepsInput />}

      <Button type="submit" disabled={isPending || file.length === 0} className="w-full">
        {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
        {isPending ? "Scanning" : "Run vulnerability scan"}
      </Button>

      {file.length === 0 && <NeedsInput>Choose an AIBOM file, or try an example, to start.</NeedsInput>}

      {error && <ErrorBox error={error} hint={HF_HINT} />}

      <p className="sr-only" aria-live="polite">
        {data && `Scan done: ${data.total_vulnerabilities} findings across ${data.components.length} components${failed ? `, ${failed} could not be scanned` : ""}.`}
      </p>

      {data && (
        <>
          <Separator />
          {stale(inputs) && <StaleNote />}
          <div className="flex flex-wrap items-center gap-2">
            {failed > 0 && (
              <div className="flex items-center gap-2 text-sm font-medium">
                <StatusIcon state="warn" />
                {failed} of {data.components.length} component{data.components.length !== 1 ? "s" : ""} could not be scanned
              </div>
            )}
            {data.total_vulnerabilities === 0 ? (
              // A failed scan is not a clean scan: only claim "no findings" when every component was scanned.
              failed === 0 && (
                <div className="flex items-center gap-2 text-sm font-medium text-success">
                  <StatusIcon state="ok" />
                  No findings across {data.components.length} component{data.components.length !== 1 ? "s" : ""}
                </div>
              )
            ) : (
              <div className="flex items-center gap-2 text-sm font-medium text-destructive">
                <StatusIcon state="fail" />
                {data.total_vulnerabilities} finding{data.total_vulnerabilities !== 1 ? "s" : ""} across{" "}
                {data.components.length} component{data.components.length !== 1 ? "s" : ""}
              </div>
            )}
          </div>
          {data.components.length === 0 && (
            <p className="text-xs text-muted-foreground">The BOM has no Hugging Face model or dataset components to scan.</p>
          )}
          <div className="max-h-[36rem] overflow-y-auto space-y-2 pr-1">
            {data.components.map((c, i) => <ComponentCard key={i} comp={c} />)}
          </div>
          {data.enriched && <BOMPreview file={data.enriched} title="Updated BOM with vulnerabilities" />}
          <CliCommand command={vulnScanCmd(file[0]?.name ?? "aibom.cdx.json", enrich, output, hf.opts)} />
        </>
      )}
    </form>
  );
}
