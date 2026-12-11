import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { EXAMPLE_AIBOM, EXAMPLE_UNSAFE, FilePicker, useFiles } from "@/components/file-picker";
import { CliCommand } from "@/components/cli-command";
import { ScoreBar } from "@/components/score-bar";
import { ErrorBox, FILE_HINT, NeedsInput, StaleNote } from "@/components/bom-preview";
import { validateCmd } from "@/lib/cli";
import { fileKey } from "@/lib/files";
import { selectClass } from "@/lib/output";
import { Disclosure } from "@/components/disclosure";
import { CheckboxField } from "@/components/checkbox-field";
import { StatusIcon, STATUS_TEXT, type Status } from "@/components/status-icon";
import { useRun } from "@/hooks/use-run";
import { engine } from "@/engine/client";
import type { Severity, ValidateResult } from "@/lib/types";

const SEVERITIES = ["critical", "high", "medium", "low", "info"];

export function ValidatePanel({ incoming, onOpenCompleteness }: { incoming?: File; onOpenCompleteness: (bom: File) => void }) {
  const [file, setFile] = useFiles(incoming);
  const [strict, setStrict] = useState(false);
  const [failSeverity, setFailSeverity] = useState<Severity>("medium");
  const [minScore, setMinScore] = useState(0);
  const { data, error, isPending, run, stale } = useRun<ValidateResult>();
  const inputs = JSON.stringify([fileKey(file), strict, failSeverity, minScore]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (file.length === 0) return;
    await run(
      async () => engine.validate({ bom: await file[0].text(), strict, min_score: minScore / 100, fail_severity: failSeverity }),
      inputs,
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <FilePicker
        id="validate-bom"
        label="AIBOM file (JSON or XML)"
        files={file}
        onChange={setFile}
        examples={[EXAMPLE_AIBOM, EXAMPLE_UNSAFE]}
      />

      <Separator />

      <Disclosure
        title="Validation"
        summary={[
          strict ? `Strict, fails on ${failSeverity} or higher` : "Not strict",
          minScore > 0 ? `minimum score ${minScore}%` : "no minimum score",
        ].join(", ")}
      >
        <div className="space-y-4">
          <CheckboxField
            checked={strict}
            onChange={setStrict}
            hint="Treats missing required fields (on the model and its datasets) and vulnerabilities at or above the fail severity as errors, so the BOM is reported invalid. Use it when the BOM must be audit-ready."
          >
            Strict mode <code className="font-mono text-xs text-muted-foreground">--strict</code>
          </CheckboxField>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="fail-severity" className={strict ? undefined : "text-muted-foreground"}>
                Fail severity {!strict && <span className="font-normal">(turn on strict mode)</span>}
              </Label>
              <select
                id="fail-severity"
                className={selectClass}
                value={failSeverity}
                disabled={!strict}
                aria-describedby="fail-severity-hint"
                onChange={(e) => setFailSeverity(e.target.value as Severity)}
              >
                {SEVERITIES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
              <p id="fail-severity-hint" className="text-xs text-muted-foreground">
                A vulnerability at this level or higher makes the BOM invalid.
              </p>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="min-score">Minimum completeness score (%)</Label>
              <Input
                id="min-score"
                type="number"
                min={0}
                max={100}
                aria-describedby="min-score-hint"
                value={minScore}
                onChange={(e) => setMinScore(Math.min(100, Math.max(0, Math.round(Number(e.target.value)) || 0)))}
              />
              <p id="min-score-hint" className="text-xs text-muted-foreground">
                The BOM is invalid below this score. 0 turns the check off.
              </p>
            </div>
          </div>
        </div>
      </Disclosure>

      <Button type="submit" disabled={isPending || file.length === 0} className="w-full">
        {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
        {isPending ? "Validating" : "Validate BOM"}
      </Button>

      {file.length === 0 && <NeedsInput>Choose an AIBOM file, or try an example, to start.</NeedsInput>}

      {error && <ErrorBox error={error} hint={FILE_HINT} />}

      <p className="sr-only" aria-live="polite">
        {data && (data.valid ? "The BOM is valid." : "The BOM is invalid. See the errors below.")}
      </p>

      {data && (
        <>
          <Separator />
          {stale(inputs) && <StaleNote />}
          <ValidateReport data={data} onOpenCompleteness={() => file[0] && onOpenCompleteness(file[0])} />
          <CliCommand command={validateCmd(file[0]?.name ?? "aibom.cdx.json", strict, failSeverity, minScore)} />
        </>
      )}
    </form>
  );
}

function ValidateReport({ data, onOpenCompleteness }: { data: ValidateResult; onOpenCompleteness: () => void }) {
  const datasets = Object.entries(data.dataset_results);
  const dsErrors = datasets.flatMap(([ref, d]) => d.errors.map((e) => `[${d.dataset_ref || ref}] ${e}`));
  const dsWarnings = datasets.flatMap(([ref, d]) => d.warnings.map((w) => `[${d.dataset_ref || ref}] ${w}`));
  const errors = [...data.errors, ...dsErrors];
  const warnings = [...data.warnings, ...dsWarnings];

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        {data.valid ? (
          <><StatusIcon state="ok" /><span className="text-sm font-semibold text-success">Valid</span></>
        ) : (
          <><StatusIcon state="fail" /><span className="text-sm font-semibold text-destructive">Invalid</span></>
        )}
        <span className="text-xs text-muted-foreground">
          {data.valid ? "the CLI would exit with code 0 (pass)" : "the CLI would exit with code 2 (fails a CI step)"}
        </span>
        {data.model_id && <span className="text-xs text-muted-foreground font-mono sm:ml-auto truncate">{data.model_id}</span>}
      </div>

      <div className="space-y-2 rounded-md border p-4">
        <p className="text-xs font-medium">Structural checks</p>
        <Check label="The file can be read as a CycloneDX BOM" ok={data.decoded} />
        <Check
          label={
            data.schema_skipped
              ? `Matches the CycloneDX JSON schema: skipped (${data.schema_skipped})`
              : `Matches the CycloneDX JSON schema${data.schema_violations.length ? `: ${data.schema_violations.length} violation(s)` : ""}`
          }
          ok={data.schema_skipped ? undefined : data.schema_violations.length === 0}
        />
        <Check
          label={`Every component has its own ID (bom-ref)${data.duplicate_refs.length ? `: ${data.duplicate_refs.length} duplicate(s)` : ""}`}
          ok={data.decoded ? data.duplicate_refs.length === 0 : undefined}
        />
        <Check
          label={`Every reference points to a component in the BOM${data.dangling_refs.length ? `: ${data.dangling_refs.length} point nowhere (warning)` : ""}`}
          ok={data.decoded ? data.dangling_refs.length === 0 : undefined}
          warnOnly
        />
      </div>

      {data.decoded && (
        <div className="rounded-md border p-4 space-y-3">
          <p className="text-xs font-medium">Completeness scores</p>
          <ScoreBar label={data.model_id || "Model"} score={data.completeness_score} />
          {datasets.map(([ref, d]) => (
            <ScoreBar key={ref} label={d.dataset_ref || ref} score={d.completeness_score} />
          ))}
        </div>
      )}

      {errors.length > 0 && <MessageList title="Errors" items={errors} tone="error" />}
      {warnings.length > 0 && <MessageList title="Warnings" items={warnings} tone="warning" />}

      <p className="text-xs text-muted-foreground">
        For a field-by-field breakdown of what is missing, open the{" "}
        <button type="button" onClick={onOpenCompleteness} className="font-medium text-foreground underline underline-offset-2">
          Completeness tab
        </button>{" "}
        with this BOM.
      </p>
    </div>
  );
}

/** ok: true passed, false failed, undefined not applicable. */
function Check({ label, ok, warnOnly = false }: { label: string; ok: boolean | undefined; warnOnly?: boolean }) {
  const state: Status = ok === undefined ? "na" : ok ? "ok" : warnOnly ? "warn" : "fail";
  return (
    <div className="flex items-center gap-2">
      <StatusIcon state={state} />
      <span className={`text-xs ${state === "ok" ? "text-muted-foreground" : STATUS_TEXT[state]}`}>{label}</span>
    </div>
  );
}

function MessageList({ title, items, tone }: { title: string; items: string[]; tone: "error" | "warning" }) {
  return (
    <div className="space-y-1.5">
      <p className="text-xs font-medium text-muted-foreground">{title}</p>
      <ul className={`max-h-48 space-y-1 overflow-y-auto rounded-md p-4 ${tone === "error" ? "bg-destructive/10 text-destructive" : "bg-muted text-foreground"}`}>
        {items.map((m, i) => (
          <li key={i} className="text-xs break-words">{m}</li>
        ))}
      </ul>
    </div>
  );
}
