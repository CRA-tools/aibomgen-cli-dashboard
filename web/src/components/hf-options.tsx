import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { useHFOptions } from "@/hooks/use-hf-options";
import { Disclosure } from "@/components/disclosure";
import { CheckboxField } from "@/components/checkbox-field";

export function HFOptionsFields({ id, hf }: { id: string; hf: ReturnType<typeof useHFOptions> }) {
  const { opts, remember, update } = hf;
  const endpoint = opts.hf_base_url ? opts.hf_base_url.replace(/^https?:\/\//, "") : "public Hub";
  return (
    <Disclosure
      title="Hugging Face settings"
      summary={`${opts.hf_token ? "Token set" : "No token"}, ${endpoint}, ${opts.hf_timeout}s timeout`}
    >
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
            onChange={(e) => update({ ...opts, hf_timeout: Math.max(0, Math.round(Number(e.target.value)) || 0) })}
          />
        </div>
      </div>
      <CheckboxField checked={remember} onChange={(v) => update(opts, v)}>
        Remember the token in this browser tab. It is only ever sent to the Hugging Face endpoint, straight from your browser.
      </CheckboxField>
    </div>
    </Disclosure>
  );
}
