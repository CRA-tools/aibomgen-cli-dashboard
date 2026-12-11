import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";

/** A shell command with a copy button; `label` says what it is ("Same run with the CLI"). */
export function CliCommand({ command, label = "Same run with the CLI" }: { command: string; label?: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(command);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard can be blocked (permissions, insecure context); the command stays selectable.
    }
  }

  return (
    <div className="space-y-1">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <div className="flex items-stretch overflow-hidden rounded-md bg-primary text-primary-foreground">
        <pre className="min-w-0 flex-1 overflow-x-auto px-4 py-3 font-mono text-xs leading-relaxed selection:bg-ring/50">{command}</pre>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={copy}
          className="h-auto shrink-0 rounded-none border-l border-primary-foreground/15 text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground"
        >
          {copied ? <Check aria-hidden /> : <Copy aria-hidden />}
          <span aria-live="polite">{copied ? "Copied" : "Copy"}</span>
        </Button>
      </div>
    </div>
  );
}
