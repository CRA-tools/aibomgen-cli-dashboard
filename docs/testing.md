# Testing and quality

## Test layers

| Layer | Tool | Where | What it covers |
| --- | --- | --- | --- |
| Engine unit tests | `go test` | [`engine/core/*_test.go`](../engine/core) | Every operation against fixture BOMs and the CLI's offline dummy BOM; Hugging Face calls against a local test server. Runs with the race detector. |
| Engine fuzzing | Go native fuzzing | [`engine/core/fuzz_test.go`](../engine/core/fuzz_test.go) | Arbitrary bytes through `DecodeBOM`, `Completeness` and `Validate` must never panic. CI runs the seed corpus. |
| Web unit and component tests | Vitest, Testing Library, jsdom | `web/src/**/*.test.ts(x)` | CLI command builders, file handling, the engine client protocol, the `useRun` hook, and the Completeness panel with a mocked engine. |
| End-to-end smoke | Playwright (Chromium) | [`web/e2e/smoke.spec.ts`](../web/e2e/smoke.spec.ts) | The production build with the real WebAssembly engine: loads the site, runs Completeness on a bundled example and checks that the Content Security Policy is not violated. Offline. |

## Running them

```bash
make test                      # Go tests and Vitest
make e2e                       # production build, then Playwright
cd web && npm run test:coverage  # Vitest with coverage report in web/coverage
cd engine && go test -run '^$' -fuzz FuzzAnalyze -fuzztime 5m ./core  # fuzz locally
```

The first Playwright run needs a browser: `cd web && npx playwright install chromium`.

## Static analysis and supply chain checks

| Check | Runs in | Fails the build on |
| --- | --- | --- |
| `go vet` (native and js/wasm), `go mod tidy -diff` | CI | any finding |
| golangci-lint (errcheck, staticcheck, govet, unused, ...; [`engine/.golangci.yml`](../engine/.golangci.yml)) | CI | any finding |
| ESLint with typescript-eslint and React hooks rules, `tsc` | CI | any finding |
| UI style and copy checks (theme tokens only, no typographic dashes) | CI | any match |
| govulncheck (native and js/wasm) | CI, release | a reachable known vulnerability |
| `npm audit signatures` | CI | a package without a valid registry signature |
| Dependency review | Pull requests | a new dependency with a high or critical advisory |
| CodeQL (Go, TypeScript, GitHub Actions) | PRs, main, weekly | alerts in code scanning |
| zizmor | CI | workflow security issues |
| OpenSSF Scorecard | main, weekly | published score and code scanning alerts |
| Dependabot (Go, npm, Actions; 7-day cooldown) | weekly | opens update PRs |

The example SBOMs in `web/public/examples` (and the test fixture copy) are deliberately vulnerable demo data. An `osv-scanner.toml` next to each ([examples](../web/public/examples/osv-scanner.toml), [fixture](../engine/core/testdata/osv-scanner.toml)) tells osv-scanner and Scorecard's Vulnerabilities check to ignore their advisories; osv-scanner only reads the config in the scanned file's own directory. The release SBOM excludes them.

## Coverage

CI fails when coverage drops below a floor. Raise the floor when coverage goes up.

| Part | Floor | At v0.1.0 |
| --- | --- | --- |
| Go engine (statements) | 65% | 72% |
| Web (lines) | 25% | 29% |

Web coverage is low because most panels and pages only have the end-to-end smoke test. Component tests for the Generate, Validate, Merge and Vulnerability Scan panels are the next step, following `completeness-panel.test.tsx`.

## Evidence

- CI runs: [Actions](https://github.com/CRA-tools/aibomgen-cli-dashboard/actions)
- Code scanning (CodeQL, Scorecard, zizmor): [Security tab](https://github.com/CRA-tools/aibomgen-cli-dashboard/security/code-scanning)
- OpenSSF Scorecard: [scorecard.dev](https://scorecard.dev/viewer/?uri=github.com/CRA-tools/aibomgen-cli-dashboard)
- Signed releases with SBOMs: [Releases](https://github.com/CRA-tools/aibomgen-cli-dashboard/releases)
