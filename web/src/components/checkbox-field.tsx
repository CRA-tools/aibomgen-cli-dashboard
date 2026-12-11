import { useId } from "react";

/** A labelled checkbox with an optional hint underneath. */
export function CheckboxField({
  checked,
  onChange,
  hint,
  children,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  hint?: React.ReactNode;
  children: React.ReactNode;
}) {
  const hintId = useId();
  return (
    <div className="space-y-1">
      <label className="flex cursor-pointer select-none items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          aria-describedby={hint ? hintId : undefined}
          className="h-4 w-4 shrink-0 rounded border-border"
        />
        <span>{children}</span>
      </label>
      {hint && (
        <p id={hintId} className="pl-6 text-xs text-muted-foreground">
          {hint}
        </p>
      )}
    </div>
  );
}
