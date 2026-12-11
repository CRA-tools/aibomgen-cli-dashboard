// The aibomgen-cli command that does what a dashboard run just did, so visitors can copy it into CI.
// Flag names mirror cmd/aibomgen-cli in aibomgen-cli v0.3.0; keep in sync when upgrading.
import type { HFOptions, Output, Severity } from "@/lib/types";

const CLI = "aibomgen-cli";

/** Shell-quote only when needed, so common file names stay readable. */
export function q(arg: string): string {
  return /^[\w./@:=+-]+$/.test(arg) ? arg : `'${arg.replace(/'/g, `'\\''`)}'`;
}

// The token is never put in the command: the CLI reads $HF_TOKEN by default.
function hfFlags(hf: HFOptions): string[] {
  const f: string[] = [];
  if (hf.hf_base_url) f.push("--hf-base-url", q(hf.hf_base_url));
  if (hf.hf_timeout && hf.hf_timeout !== 10) f.push("--hf-timeout", String(hf.hf_timeout));
  return f;
}

const outFlags = (o: Output) => [...(o.format === "xml" ? ["-f", "xml"] : []), ...(o.spec ? ["--spec", o.spec] : [])];

export function generateCmd(modelIds: string[], securityScan: boolean, output: Output, hf: HFOptions): string {
  return [CLI, "generate", ...modelIds.flatMap((m) => ["-m", q(m)]), ...outFlags(output), ...(securityScan ? [] : ["--no-security-scan"]), ...hfFlags(hf)].join(" ");
}

export function completenessCmd(file: string): string {
  return [CLI, "completeness", q(file)].join(" ");
}

export function validateCmd(file: string, strict: boolean, failSeverity: Severity, minScorePct: number): string {
  return [
    CLI, "validate", q(file),
    ...(strict ? ["--strict"] : []),
    ...(strict && failSeverity !== "medium" ? ["--fail-severity", failSeverity] : []),
    ...(minScorePct > 0 ? ["--min-score", String(minScorePct / 100)] : []),
  ].join(" ");
}

// merge has no --spec flag; the output file's extension picks JSON or XML.
export function mergeCmd(sbom: string, aiboms: string[], dedup: boolean, output: Output): string {
  return [
    CLI, "merge", "--sbom", q(sbom), ...aiboms.flatMap((a) => ["--aibom", q(a)]),
    "-o", output.format === "xml" ? "merged.cdx.xml" : "merged.cdx.json",
    ...(dedup ? [] : ["--no-deduplicate"]),
  ].join(" ");
}

// Without -o the CLI overwrites the input in its own format, so name the output when it differs.
export function vulnScanCmd(file: string, enrich: boolean, output: Output, hf: HFOptions, outName?: string): string {
  return [
    CLI, "vuln-scan", q(file),
    ...(enrich ? ["--enrich", "--yes", ...(outName && outName !== file ? ["-o", q(outName)] : []), ...(output.spec ? ["--spec", output.spec] : [])] : []),
    ...hfFlags(hf),
  ].join(" ");
}
