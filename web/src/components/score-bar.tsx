interface ScoreBarProps {
  score: number; // 0 to 1
  /** Shown on the left; without it the bar shows "N% complete" and passed/total. */
  label?: string;
  passed?: number;
  total?: number;
}

/**
 * Completeness as a neutral measure: how many of the fields aibomgen-cli checks are filled.
 * Deliberately no good/bad colour or wording: the score is not a compliance verdict.
 */
export function ScoreBar({ score, label, passed, total }: ScoreBarProps) {
  const pct = Math.round(score * 100);

  return (
    <div className="space-y-1">
      {label ? (
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="text-muted-foreground truncate">{label}</span>
          <span className="font-medium tabular-nums shrink-0">{pct}%</span>
        </div>
      ) : (
        <div className="flex items-center justify-between text-sm">
          <span className="font-medium tabular-nums">{pct}% of checked fields filled</span>
          <span className="text-muted-foreground tabular-nums">
            {passed}/{total} fields
          </span>
        </div>
      )}
      <div
        role="meter"
        aria-label={label ? `${label} completeness` : "Completeness"}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
        aria-valuetext={`${pct}%`}
        className="h-2 w-full overflow-hidden rounded-full bg-muted"
      >
        <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
