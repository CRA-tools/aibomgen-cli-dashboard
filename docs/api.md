# Engine API

The engine is aibomgen-cli v0.3.0 compiled to WebAssembly. It has one entry point and six operations. Requests and results are JSON. Field names below are the JSON names; the Go types in [`engine/core`](../engine/core) are the source of truth (`cd engine && go doc -all ./core`), and [`web/src/lib/types.ts`](../web/src/lib/types.ts) mirrors them for the web app.

## Entry point

[`engine/main.go`](../engine/main.go) sets one global function in the Web Worker:

```ts
aibomgenCall(op: string, request: string, onProgress?: (json: string) => void): Promise<string>
```

- `request` and the resolved string are JSON.
- The promise rejects with an `Error` whose message is the Go error text. An unknown `op` rejects with `unknown operation "<op>"`. A Go panic is recovered and rejects with `engine panic: ...`, so one bad input does not kill the engine.
- `onProgress` is only called by `generate`.

The web app never calls this directly. [`web/src/engine/worker.ts`](../web/src/engine/worker.ts) loads the WebAssembly module, and [`web/src/engine/client.ts`](../web/src/engine/client.ts) wraps the worker in typed promises (`engine.generate(...)`, `engine.validate(...)`, ...).

### Worker message protocol

| Direction | Message |
| --- | --- |
| main to worker | `{type: "init", base}` once, then `{id, op, req}` per call |
| worker to main | `{type: "ready", info}` or `{type: "failed", error}` at start-up |
| worker to main | `{id, progress}` zero or more times, then `{id, result}` or `{id, error}` |

## Shared types

| Type | Fields |
| --- | --- |
| `Output` | `format`: `"json"` (default) or `"xml"`. `spec`: CycloneDX version such as `"1.6"`; empty keeps the BOM's own (1.7 for new BOMs). |
| `File` | `name`, `content`: an encoded BOM ready to download. |
| `HFOptions` | `hf_token` (optional, only sent to the HF endpoint), `hf_base_url` (empty is `https://huggingface.co`), `hf_timeout` (seconds per request, 0 is 10). |

## Operations

### `version`

Request: `{}`. Result: `{aibomgen_version, go_version}`, read from the Go build info.

### `generate` (`aibomgen-cli generate`)

Request: `HFOptions` plus

| Field | Meaning |
| --- | --- |
| `model_ids` | `"org/name"` or `"org/name@revision"`; blank entries are ignored |
| `no_security_scan` | skip the Hugging Face security scan (`--no-security-scan`) |
| `output` | `Output` |

Result: `{boms: [{model_ref, model_name, file}], skipped: [{model_ref, reason}]}`. File names follow the CLI: `<model-ref>.aibom.cdx.json` or `.xml`.

Progress events: `{type, model_id, message, index, total, datasets, error?}` where `type` is one of `scan_start`, `scan_complete`, `fetch_start`, `fetch_api_complete`, `fetch_readme_complete`, `fetch_security_scan_complete`, `build_start`, `build_complete`, `dataset_start`, `dataset_complete`, `dataset_error`, `model_complete`, `error`.

### `completeness` (`aibomgen-cli completeness`)

Request: `{bom}` (JSON or XML text). Result: `{model_id, score, passed, total, missing_required, missing_optional, dataset_results}`, where `score` is 0 to 1 and `dataset_results` maps a dataset reference to the same fields for that dataset.

### `validate` (`aibomgen-cli validate`)

Request: `{bom, strict, min_score, fail_severity}`. `min_score` is 0 to 1 and is enforced with or without `strict`; `fail_severity` is `critical`, `high`, `medium` (default), `low` or `info`.

Result: `{model_id, valid, errors, warnings, completeness_score, missing_required, missing_optional, dataset_results}`, plus the individual checks: `decoded`, `schema_violations`, `schema_skipped` (why the JSON schema check did not run, for example XML input), `duplicate_refs`, `dangling_refs`. Validation problems are reported in the result; the call only rejects on a malformed request.

### `merge` (`aibomgen-cli merge`)

Request: `{sbom: {name, content}, aiboms: [{name, content}], no_deduplicate, output}`. `merge` has no `--spec` in the CLI, so `output.spec` is ignored.

Result: `{file, sbom_component_count, aibom_component_count, duplicates_removed, vulnerability_count, sbom_components, model_components, dataset_components, metadata_component}`.

### `vulnscan` (`aibomgen-cli vuln-scan`)

Request: `HFOptions` plus `{bom, enrich, output, name}`. With `enrich`, the findings are written into the BOM, which is encoded with `output` and named after `name`.

Result: `{components: [{component_ref, model_id, vulnerabilities: [{id, source?, severity, description?}], files: [{path, status}], error?}], total_vulnerabilities, enriched?}`.

## Network access

Only `generate` and `vulnscan` use the network, and only to the Hugging Face endpoint in `hf_base_url`. Go's `net/http` runs on the browser's `fetch` under WebAssembly, so these requests are subject to the browser's CORS rules and the page's Content Security Policy. Every other operation is local.
