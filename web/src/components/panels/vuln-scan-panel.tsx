import { useState } from "react";
import { AlertTriangle, CheckCircle2, Loader2, ShieldAlert, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { FilePicker } from "@/components/file-picker";
import { HFOptionsFields } from "@/components/hf-options";
import { useHFOptions } from "@/hooks/use-hf-options";
import { OutputOptions } from "@/components/output-options";
import { DEFAULT_OUTPUT } from "@/lib/output";
import { BOMPreview, ErrorBox } from "@/components/bom-preview";
import { useRun } from "@/hooks/use-run";
import { engine } from "@/engine/client";
import type { ComponentScan, Finding, VulnScanResult } from "@/lib/types";

function severityClass(severity?: string): string {
  switch (severity?.toLowerCase()) {
    case "critical": return "bg-red-100 text-red-800 border-red-300";
    case "high":     return "bg-orange-100 text-orange-800 border-orange-300";
    case "medium":   return "bg-amber-100 text-amber-800 border-amber-300";
    case "low":      return "bg-yellow-100 text-yellow-800 border-yellow-300";
    case "info":
    case "none":     return "bg-blue-100 text-blue-700 border-blue-300";
    default:         return "bg-muted text-muted-foreground";
  }
}

function FindingRow({ f }: { f: Finding }) {
  return (
    <div className="flex items-start gap-2 rounded-md border p-2 text-xs">
      <Badge variant="outline" className={`shrink-0 capitalize ${severityClass(f.severity)}`}>
        {f.severity || "unknown"}
      </Badge>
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
        className="flex w-full items-center gap-3 px-3 py-2.5 text-left hover:bg-muted/40 transition-colors rounded-md"
      >
        {comp.error ? (
          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-500" />
        ) : count > 0 ? (
          <ShieldAlert className="h-4 w-4 shrink-0 text-red-500" />
        ) : (
          <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-500" />
        )}
        <span className="font-mono text-sm font-medium flex-1 truncate">{comp.model_id}</span>
        <div className="flex items-center gap-2 shrink-0">
          {comp.error ? (
            <Badge variant="outline" className="text-amber-700 border-amber-300 bg-amber-50">scan error</Badge>
          ) : count > 0 ? (
            <Badge variant="outline" className="text-red-700 border-red-300 bg-red-50">
              {count} finding{count !== 1 ? "s" : ""}
            </Badge>
          ) : (
            <Badge variant="outline" className="text-emerald-700 border-emerald-300 bg-emerald-50">clean</Badge>
          )}
          <span className="hidden sm:inline text-xs text-muted-foreground">
            {comp.files.length} file{comp.files.length !== 1 ? "s" : ""} scanned
          </span>
          <span className="text-xs text-muted-foreground">{expanded ? "▲" : "▼"}</span>
        </div>
      </button>

      {expanded && (
        <div className="border-t px-3 py-2.5 space-y-2">
          {comp.component_ref && <p className="text-xs text-muted-foreground font-mono break-all">ref: {comp.component_ref}</p>}
          {comp.error && (
            <p className="rounded-md bg-amber-50 border border-amber-200 px-2 py-1.5 text-xs text-amber-800">{comp.error}</p>
          )}
          {count > 0 ? (
            <div className="max-h-64 overflow-y-auto space-y-1.5 pr-1">
              {comp.vulnerabilities.map((f, i) => <FindingRow key={i} f={f} />)}
            </div>
          ) : !comp.error ? (
            <p className="text-xs text-emerald-600">No findings from any scanner.</p>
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

export function VulnScanPanel() {
  const [file, setFile] = useState<File[]>([]);
  const [enrich, setEnrich] = useState(false);
  const [output, setOutput] = useState(DEFAULT_OUTPUT);
  const hf = useHFOptions();
  const { data, error, isPending, run } = useRun<VulnScanResult>();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (file.length === 0) { toast.error("Select a BOM file first."); return; }
    const res = await run(async () =>
      engine.vulnscan({ ...hf.opts, bom: await file[0].text(), name: file[0].name, enrich, output }),
    );
    if (res) toast.success("Vulnerability scan done.");
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <FilePicker id="vulnscan-bom" label="AIBOM file (JSON or XML)" files={file} onChange={setFile} />

      <Separator />

      <HFOptionsFields id="vs" hf={hf} />

      <label className="flex items-center gap-2 text-sm cursor-pointer select-none">
        <input
          type="checkbox"
          checked={enrich}
          onChange={(e) => setEnrich(e.target.checked)}
          className="h-4 w-4 rounded border-border"
        />
        Write the findings into the BOM as CycloneDX vulnerabilities (download the updated BOM)
      </label>

      {enrich && <OutputOptions id="vs" value={output} onChange={setOutput} />}

      <Button type="submit" disabled={isPending || file.length === 0} className="w-full">
        {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
        {isPending ? "Scanning…" : "Run vulnerability scan"}
      </Button>

      {error && <ErrorBox error={error} />}

      {data && (
        <>
          <Separator />
          <div className="flex flex-wrap items-center gap-3">
            {data.total_vulnerabilities === 0 ? (
              <div className="flex items-center gap-1.5 text-emerald-600 text-sm font-medium">
                <CheckCircle2 className="h-4 w-4" />
                No findings across {data.components.length} component{data.components.length !== 1 ? "s" : ""}
              </div>
            ) : (
              <div className="flex items-center gap-1.5 text-red-600 text-sm font-medium">
                <ShieldAlert className="h-4 w-4" />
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
        </>
      )}
    </form>
  );
}
