import { Label } from "@/components/ui/label";
import { Disclosure } from "@/components/disclosure";
import { selectClass } from "@/lib/output";
import type { Output, OutputFormat } from "@/lib/types";

// CycloneDX versions aibomgen-cli can write (--spec). "" means: the latest (1.7) for a new BOM,
// or the uploaded BOM's own version when an existing BOM is rewritten (`keepsInput`).
const SPECS = ["", "1.6", "1.5", "1.4", "1.3", "1.2"];

/**
 * The output settings of a tool, collapsed. `noSpec` hides the spec version for commands without
 * --spec (merge); `children` holds the tool's other options and `note` describes them in the summary.
 */
export function OutputOptions({
  id,
  value,
  onChange,
  keepsInput = false,
  noSpec = false,
  note,
  children,
}: {
  id: string;
  value: Output;
  onChange: (o: Output) => void;
  keepsInput?: boolean;
  noSpec?: boolean;
  note?: string;
  children?: React.ReactNode;
}) {
  const defaultSpec = keepsInput ? "Same as input" : "Latest (1.7)";
  const summary = [
    value.format.toUpperCase(),
    !noSpec && `CycloneDX ${value.spec || defaultSpec.toLowerCase()}`,
    note,
  ].filter(Boolean).join(", ");
  return (
    <Disclosure title="Output" summary={summary}>
      <div className="space-y-4">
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
          {!noSpec && (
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
                    {s === "" ? defaultSpec : s}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
        {children}
      </div>
    </Disclosure>
  );
}
