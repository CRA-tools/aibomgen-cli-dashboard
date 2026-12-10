import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { useHFOptions } from "@/hooks/use-hf-options";

export function HFOptionsFields({ id, hf }: { id: string; hf: ReturnType<typeof useHFOptions> }) {
  const { opts, remember, update } = hf;
  return (
    <div className="space-y-3">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-1.5">
          <Label htmlFor={`${id}-token`}>
            HF token <span className="text-muted-foreground">(optional)</span>
          </Label>
          <Input
            id={`${id}-token`}
            type="password"
            autoComplete="off"
            placeholder="hf_..."
            value={opts.hf_token}
            onChange={(e) => update({ ...opts, hf_token: e.target.value })}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={`${id}-base`}>
            HF endpoint <span className="text-muted-foreground">(optional)</span>
          </Label>
          <Input
            id={`${id}-base`}
            type="url"
            placeholder="https://huggingface.co"
            value={opts.hf_base_url}
            onChange={(e) => update({ ...opts, hf_base_url: e.target.value })}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={`${id}-timeout`}>Timeout per request (s)</Label>
          <Input
            id={`${id}-timeout`}
            type="number"
            min={1}
            max={300}
            value={opts.hf_timeout}
            onChange={(e) => update({ ...opts, hf_timeout: Number(e.target.value) })}
          />
        </div>
      </div>
      <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer select-none">
        <input
          type="checkbox"
          checked={remember}
          onChange={(e) => update(opts, e.target.checked)}
          className="h-3.5 w-3.5 rounded border-border"
        />
        Remember the token in this browser tab. It is only ever sent to the Hugging Face endpoint, straight from your browser.
      </label>
    </div>
  );
}
