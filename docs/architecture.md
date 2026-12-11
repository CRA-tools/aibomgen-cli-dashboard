# Architecture

The dashboard is a static site. aibomgen-cli's Go library is compiled to WebAssembly and runs in a Web Worker in the visitor's browser. There is no backend.

## Components

```mermaid
flowchart LR
  subgraph Browser["Browser tab"]
    subgraph Main["Main thread (React)"]
      Pages["Pages: Dashboard, CLI/CI, FAQ<br/>web/src/pages"]
      Panels["Panels: Generate, Completeness,<br/>Validate, Merge, Vuln scan<br/>web/src/components/panels"]
      Client["Engine client<br/>web/src/engine/client.ts"]
      CLI["CLI command builders<br/>web/src/lib/cli.ts"]
    end
    subgraph Worker["Web Worker"]
      W["worker.ts"]
      Exec["wasm_exec.js (Go runtime glue)"]
      Wasm["aibomgen.wasm<br/>engine/main.go + engine/core"]
      Lib["aibomgen-cli v0.3.0<br/>pkg/aibomgen/*"]
    end
  end
  HF[("Hugging Face Hub<br/>or configured endpoint")]

  Pages --> Panels
  Panels --> Client
  Panels --> CLI
  Client -- "postMessage {id, op, req}" --> W
  W --> Exec --> Wasm --> Lib
  Lib -- "fetch (generate, vulnscan)" --> HF
```

| Part | Responsibility |
| --- | --- |
| [`web/src/pages`](../web/src/pages) | Three hash-routed pages. The Dashboard stays mounted while hidden, so results survive navigation. |
| [`web/src/components/panels`](../web/src/components/panels) | One panel per CLI command: form, run, result, and the equivalent CLI command. |
| [`web/src/lib/cli.ts`](../web/src/lib/cli.ts) | Builds the `aibomgen-cli` commands shown to users from the same options the panel sends to the engine, so the two cannot drift. |
| [`web/src/engine/client.ts`](../web/src/engine/client.ts) | Typed promise RPC to the worker, request IDs, progress routing, and an engine status store. |
| [`web/src/engine/worker.ts`](../web/src/engine/worker.ts) | Loads `wasm_exec.js` and `aibomgen.wasm`, then forwards calls to `aibomgenCall`. Keeps heavy work off the UI thread. |
| [`engine/main.go`](../engine/main.go) | The WebAssembly entry point: registers `aibomgenCall`, runs each call on its own goroutine, and turns panics into rejected promises. |
| [`engine/core`](../engine/core) | Plain Go that wraps aibomgen-cli's public packages behind a JSON API. Tested natively. See [api.md](api.md). |

## Data flow and trust boundaries

```mermaid
flowchart LR
  User(["User"]) -- "BOM files, model IDs, HF token" --> Tab["Browser tab<br/>(trust boundary)"]
  Tab -- "model IDs, optional token<br/>HTTPS" --> HF[("Hugging Face endpoint")]
  Pages[("GitHub Pages")] -- "static files: HTML, JS, WASM" --> Tab
```

| Data | Where it goes |
| --- | --- |
| BOM files | Read in the browser and processed in the worker. Never uploaded. |
| Model IDs | Sent to the Hugging Face endpoint by `generate` and `vulnscan`. |
| Hugging Face token | Kept in memory, or in `sessionStorage` (cleared when the tab closes) only if the user ticks "remember". Sent only to the configured HF endpoint. Never shown in the generated CLI commands. |
| Results | Stay in the tab until the user downloads them. |

What protects these guarantees:

- **Content Security Policy** (set at build time in [`web/vite.config.ts`](../web/vite.config.ts)): scripts load only from the site itself, and WebAssembly compilation is allowed with `'wasm-unsafe-eval'`. `connect-src` allows any HTTPS origin, because the Hugging Face endpoint is configurable for mirrors. No `object`, `base` or form targets are allowed, and `Referrer-Policy` is `no-referrer`.
- **Supply chain**: dependencies are pinned through `package-lock.json` and `go.sum`, npm install scripts are disabled (`web/.npmrc`), and releases are built in CI, signed and attested (see [releasing.md](releasing.md)).
- **Robustness**: the BOM entry points are fuzzed (`FuzzAnalyze`), and a panic in the engine rejects that one call instead of stopping the engine.

Report anything that breaks these guarantees as described in [SECURITY.md](../SECURITY.md).

## Build and release pipeline

```mermaid
flowchart LR
  PR["Pull request"] --> CI["ci.yml: Go lint, tests, govulncheck;<br/>web lint, build, Vitest; Playwright smoke; zizmor"]
  PR --> DR["dependency-review.yml"]
  PR --> CQ["codeql.yml: Go, TypeScript, Actions"]
  CI --> Main["main"]
  Main --> SC["scorecard.yml (also weekly)"]
  Main -- "tag vX.Y.Z" --> Rel["release.yml: test, build,<br/>zip, SBOM, checksums,<br/>cosign, provenance"]
  Rel --> GHR["GitHub release"]
  Rel --> GP["GitHub Pages (live site)"]
```

`make build` compiles the engine (`GOOS=js GOARCH=wasm`) into `web/public/aibomgen.wasm`, copies Go's `wasm_exec.js` next to it, and runs `vite build` into `web/dist`. The site uses relative asset paths, so it works from any sub-path.

## Design decisions

- **No backend.** Running the CLI in the browser keeps BOM files on the user's machine and lets the site be hosted on GitHub Pages at no cost.
- **Web Worker.** Generating BOMs blocks on network calls and schema validation; the worker keeps the UI responsive.
- **Wrapper package.** `engine/core` depends only on aibomgen-cli's public `pkg/aibomgen/*` API, so the dashboard upgrades with `go get github.com/idlab-discover/aibomgen-cli@<version>`. Small pieces of CLI logic that are not public yet are copied into `engine/core` until upstream exposes them.
- **CLI parity.** The dashboard offers only options the CLI has, and shows the equivalent command for every result.
