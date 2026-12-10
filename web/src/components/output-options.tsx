import { Label } from "@/components/ui/label";
import { selectClass } from "@/lib/output";
import type { Output, OutputFormat } from "@/lib/types";

// CycloneDX versions aibomgen-cli can write (--spec); "" keeps the latest (1.7).
const SPECS = ["", "1.6", "1.5", "1.4", "1.3", "1.2"];

export function OutputOptions({ id, value, onChange }: { id: string; value: Output; onChange: (o: Output) => void }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="space-y-1.5">
        <Label htmlFor={`${id}-format`}>Output format</Label>
        <select
          id={`${id}-format`}
          className={selectClass}
          value={value.format}
          onChange={(e) => onChange({ ...value, format: e.target.value as OutputFormat })}
        >
          <option value="json">JSON (.cdx.json)</option>
          <option value="xml">XML (.cdx.xml)</option>
        </select>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor={`${id}-spec`}>CycloneDX spec version</Label>
        <select
          id={`${id}-spec`}
          className={selectClass}
          value={value.spec}
          onChange={(e) => onChange({ ...value, spec: e.target.value })}
        >
          {SPECS.map((s) => (
            <option key={s} value={s}>
              {s === "" ? "Latest (1.7)" : s}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
