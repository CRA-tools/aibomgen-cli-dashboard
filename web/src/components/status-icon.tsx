import { AlertTriangle, CheckCircle2, MinusCircle, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";

export type Status = "ok" | "fail" | "warn" | "na";

// The one status vocabulary: shape carries the meaning, colour only through tokens.
const ICON = { ok: CheckCircle2, fail: XCircle, warn: AlertTriangle, na: MinusCircle };
export const STATUS_TEXT: Record<Status, string> = {
  ok: "text-success",
  fail: "text-destructive",
  warn: "text-foreground",
  na: "text-muted-foreground",
};

export function StatusIcon({ state, className }: { state: Status; className?: string }) {
  const Icon = ICON[state];
  return <Icon className={cn("h-4 w-4 shrink-0", STATUS_TEXT[state], className)} aria-hidden />;
}
