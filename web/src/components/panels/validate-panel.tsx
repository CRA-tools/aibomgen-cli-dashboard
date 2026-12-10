import { useState } from "react";
import { CheckCircle2, Info, Loader2, MinusCircle, XCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { FilePicker } from "@/components/file-picker";
import { ErrorBox } from "@/components/bom-preview";
import { selectClass } from "@/lib/output";
import { useRun } from "@/hooks/use-run";
import { engine } from "@/engine/client";
import type { Severity, ValidateResult } from "@/lib/types";

function SimpleScoreBar({ label, score }: { label: string; score: number }) {
  const pct = Math.round(score * 100);
  const colour = pct >= 80 ? "bg-emerald-500" : pct >= 50 ? "bg-amber-500" : "bg-red-500";
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-sm">
        <span className="text-xs text-muted-foreground truncate">{label}</span>
        <span className="text-xs font-medium">{pct}%</span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
        <div className={`h-full rounded-full transition-all ${colour}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export function ValidatePanel() {
  const [file, setFile] = useState<File[]>([]);
  const [strict, setStrict] = useState(false);
  const [failSeverity, setFailSeverity] = useState<Severity>("medium");
  const [minScore, setMinScore] = useState(0);
  const { data, error, isPending, run } = useRun<ValidateResult>();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (file.length === 0) { toast.error("Select a BOM file first."); return; }
    await run(async () =>
      engine.validate({ bom: await file[0].text(), strict, min_score: minScore / 100, fail_severity: failSeverity }),
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <FilePicker id="validate-bom" label="BOM file (JSON or XML)" files={file} onChange={setFile} />

      <Separator />

      <div className="space-y-3">
        <p className="text-sm font-medium">Validation options</p>
        <label className="flex items-center gap-2 text-sm cursor-pointer select-none">
          <input
            type="checkbox"
            checked={strict}
            onChange={(e) => setStrict(e.target.checked)}
            className="h-4 w-4 rounded border-border"
          />
          Strict mode: missing required fields (model and dataset) and vulnerabilities at or above the fail severity are errors
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="fail-severity">Fail severity (strict mode)</Label>
            <select
              id="fail-severity"
              className={selectClass}
              value={failSeverity}
              disabled={!strict}
              onChange={(e) => setFailSeverity(e.target.value as Severity)}
            >
              {["critical", "high", "medium", "low", "info"].map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="min-score">Minimum completeness score (%)</Label>
            <Input
              id="min-score"
              type="number"
              min={0}
              max={100}
              value={minScore}
              onChange={(e) => setMinScore(Number(e.target.value))}
            />
          </div>
        </div>
      </div>

      <Button type="submit" disabled={isPending || file.length === 0} className="w-full">
        {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
        {isPending ? "Validating…" : "Validate BOM"}
      </Button>

      {error && <ErrorBox error={error} />}

      {data && (
        <>
          <Separator />
          <ValidateReport data={data} />
        </>
      )}
    </form>
  );
}

function ValidateReport({ data }: { data: ValidateResult }) {
  const datasets = Object.entries(data.dataset_results);
  const dsErrors = datasets.flatMap(([ref, d]) => d.errors.map((e) => `[${d.dataset_ref || ref}] ${e}`));
  const dsWarnings = datasets.flatMap(([ref, d]) => d.warnings.map((w) => `[${d.dataset_ref || ref}] ${w}`));
  const errors = [...data.errors, ...dsErrors];
  const warnings = [...data.warnings, ...dsWarnings];

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        {data.valid ? (
          <><CheckCircle2 className="h-5 w-5 text-emerald-500" /><span className="font-semibold text-emerald-600">Valid</span></>
        ) : (
          <><XCircle className="h-5 w-5 text-destructive" /><span className="font-semibold text-destructive">Invalid</span></>
        )}
        <span className="text-xs text-muted-foreground">(CLI exit code {data.valid ? 0 : 2})</span>
        {data.model_id && <span className="text-xs text-muted-foreground font-mono ml-auto truncate">{data.model_id}</span>}
      </div>

      <div className="rounded-md border p-3 space-y-1.5">
        <p className="text-xs font-medium mb-2">Structural checks</p>
        <Check label="BOM decodes" ok={data.decoded} />
        <Check
          label={
            data.schema_skipped
              ? `CycloneDX JSON schema: skipped (${data.schema_skipped})`
              : `CycloneDX JSON schema${data.schema_violations.length ? `: ${data.schema_violations.length} violation(s)` : ""}`
          }
          ok={data.schema_skipped ? undefined : data.schema_violations.length === 0}
        />
        <Check
          label={`Unique bom-refs${data.duplicate_refs.length ? `: ${data.duplicate_refs.length} duplicate(s)` : ""}`}
          ok={data.decoded ? data.duplicate_refs.length === 0 : undefined}
        />
        <Check
          label={`All references resolve${data.dangling_refs.length ? `: ${data.dangling_refs.length} dangling (warning)` : ""}`}
          ok={data.decoded ? data.dangling_refs.length === 0 : undefined}
          warnOnly
        />
      </div>

      {data.decoded && (
        <div className="rounded-md border p-3 space-y-3">
          <p className="text-xs font-medium">Completeness scores</p>
          <SimpleScoreBar label={data.model_id || "Model"} score={data.completeness_score} />
          {datasets.map(([ref, d]) => (
            <SimpleScoreBar key={ref} label={d.dataset_ref || ref} score={d.completeness_score} />
          ))}
        </div>
      )}

      <MessageList title="Errors" items={errors} tone="error" empty="No errors" />
      {warnings.length > 0 && <MessageList title="Warnings" items={warnings} tone="warning" />}

      <div className="flex items-start gap-2 rounded-md bg-muted/50 px-3 py-2 text-xs text-muted-foreground">
        <Info className="h-3.5 w-3.5 mt-0.5 shrink-0" />
        For a detailed missing-field breakdown, use the
        <span className="font-medium text-foreground">Completeness</span> tab.
      </div>
    </div>
  );
}

/** ok: true passed, false failed, undefined not applicable. */
function Check({ label, ok, warnOnly = false }: { label: string; ok: boolean | undefined; warnOnly?: boolean }) {
  return (
    <div className="flex items-center gap-2">
      {ok === undefined ? (
        <MinusCircle className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
      ) : ok ? (
        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
      ) : (
        <XCircle className={`h-3.5 w-3.5 shrink-0 ${warnOnly ? "text-amber-500" : "text-destructive"}`} />
      )}
      <span className={`text-xs ${ok === false ? (warnOnly ? "text-amber-700" : "text-destructive") : "text-muted-foreground"}`}>
        {label}
      </span>
    </div>
  );
}

function MessageList({ title, items, tone, empty }: { title: string; items: string[]; tone: "error" | "warning"; empty?: string }) {
  return (
    <div className="space-y-1">
      <p className="text-xs font-medium text-muted-foreground">{title}</p>
      {items.length === 0 ? (
        <p className="text-xs text-emerald-600 px-1">{empty}</p>
      ) : (
        <div className={`max-h-48 overflow-y-auto rounded-md p-2 ${tone === "error" ? "bg-destructive/10" : "bg-amber-50"}`}>
          <ul className="space-y-1">
            {items.map((m, i) => (
              <li key={i} className={`text-xs break-words ${tone === "error" ? "text-destructive" : "text-amber-700"}`}>{m}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
