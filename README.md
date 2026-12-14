# AIBoMGen CLI: Dashboard

[![CI](https://img.shields.io/github/actions/workflow/status/CRA-tools/aibomgen-cli-dashboard/ci.yml?branch=main&label=CI)](https://github.com/CRA-tools/aibomgen-cli-dashboard/actions/workflows/ci.yml)
[![OpenSSF Scorecard](https://api.scorecard.dev/projects/github.com/CRA-tools/aibomgen-cli-dashboard/badge)](https://scorecard.dev/viewer/?uri=github.com/CRA-tools/aibomgen-cli-dashboard)
[![OpenSSF Best Practices](https://www.bestpractices.dev/projects/18157/badge)](https://www.bestpractices.dev/projects/18157)
[![OpenSSF Baseline](https://www.bestpractices.dev/projects/18157/baseline)](https://www.bestpractices.dev/projects/18157/baseline-1)
[![SLSA 2](https://slsa.dev/images/gh-badge-level2.svg)](docs/releasing.md#verifying-a-release)
[![Go version](https://img.shields.io/github/go-mod/go-version/CRA-tools/aibomgen-cli-dashboard?filename=engine%2Fgo.mod&logo=go)](engine/go.mod)
[![Dashboard](https://img.shields.io/website?url=https%3A%2F%2Fcra-tools.github.io%2Faibomgen-cli-dashboard%2F&label=dashboard)](https://cra-tools.github.io/aibomgen-cli-dashboard/)
[![Release](https://img.shields.io/github/v/release/CRA-tools/aibomgen-cli-dashboard)](https://github.com/CRA-tools/aibomgen-cli-dashboard/releases/latest)
[![License](https://img.shields.io/github/license/CRA-tools/aibomgen-cli-dashboard)](LICENSE)

A fully static web dashboard for [AIBoMGen CLI](https://github.com/idlab-discover/aibomgen-cli) **v0.3.1**. The CLI's Go library is compiled to WebAssembly and runs in your browser, so the site can be hosted on GitHub Pages with no backend.

- Your BOM files never leave your machine.
- Model and dataset metadata, and Hugging Face security scan results, are fetched straight from your browser to the Hugging Face Hub (or the endpoint you set). An optional HF token is only sent there.

| Tab | CLI equivalent |
|---|---|
| Generate | `aibomgen-cli generate` (model IDs incl. `org/name@revision`, security scan, JSON/XML, spec version) |
| Completeness | `aibomgen-cli completeness` |
| Validate | `aibomgen-cli validate` (CycloneDX JSON schema, bom-ref checks, `--strict`, `--fail-severity`, `--min-score`) |
| Merge AIBOMs + SBOM | `aibomgen-cli merge` (deduplication, vulnerabilities kept) |
| Vulnerability Scan | `aibomgen-cli vuln-scan` (optionally writes findings into the BOM) |

`scan` (needs a source directory) and `enrich` (interactive, internal to the CLI) are not in the dashboard yet; they will follow once aibomgen-cli exposes them as a library API.

## Documentation

| Document | Contents |
|---|---|
| [docs/requirements.md](docs/requirements.md) | Functional and non-functional requirements, mapped to the CLI and to tests |
| [docs/architecture.md](docs/architecture.md) | Components, data flow and trust boundaries, build and release pipeline |
| [docs/api.md](docs/api.md) | Engine API: the operations, their requests and results |
| [docs/testing.md](docs/testing.md) | Test layers, quality and supply-chain checks, coverage |
| [docs/releasing.md](docs/releasing.md) | Cutting a release and verifying its signature, SBOM and provenance |
| [CONTRIBUTING.md](CONTRIBUTING.md), [SECURITY.md](SECURITY.md), [Releases](https://github.com/CRA-tools/aibomgen-cli-dashboard/releases) | How to contribute, report a vulnerability, and what changed |

## AIBoMGen Ecosystem

This repository is part of the broader AIBoMGen ecosystem for generating, analyzing, and validating AI/ML Bills of Materials (AIBOMs).

| Repository | Purpose |
|---|---|
| [AIBoMGen CLI](https://github.com/idlab-discover/aibomgen-cli) | Command-line tool for generating AIBOMs from source code and ML artifacts |
| [AIBoMGen CLI Action](https://github.com/CRA-tools/AIBoMGen-cli-action) | GitHub Action for automated AIBOM generation in CI/CD pipelines |
| [AIBoMGen CLI Dashboard](https://github.com/CRA-tools/aibomgen-cli-dashboard) | Demo dashboard using [AIBoMGen CLI](https://github.com/idlab-discover/aibomgen-cli) |
| [AIBoMGen](https://github.com/idlab-discover/AIBoMGen) | Proof of concept research repository |
| [AIBoMGen Experiments](https://github.com/idlab-discover/AIBoMGen-experiments) | Experimental evaluations of [AIBoMGen](https://github.com/idlab-discover/AIBoMGen)|

## Development

Requirements: Go 1.27.1 or newer (required by aibomgen-cli v0.3.1; `go` fetches the pinned patched toolchain from `engine/go.mod` itself), Node.js 26 (LTS), `make`.

```bash
make dev      # build engine/ to web/public/aibomgen.wasm, then start Vite on http://localhost:5173
make test     # Go tests for the engine (native) and web unit tests
make e2e      # production build, then the Playwright smoke test
make build    # production build in web/dist
make preview  # build and serve web/dist
```

### Layout

| Path | Contents |
|---|---|
| [`engine/`](engine/) | Go module compiled to WebAssembly. [`engine/core`](engine/core/) wraps the public `pkg/aibomgen/*` packages of aibomgen-cli behind a JSON API (plain Go, tested natively); [`engine/main.go`](engine/main.go) exposes it to JavaScript as `aibomgenCall(op, requestJSON, onProgress)`. |
| [`web/`](web/) | Vite + React + Tailwind + shadcn/ui single-page app. The engine runs in a Web Worker ([`web/src/engine/`](web/src/engine/)). |
| [`.github/workflows/`](.github/workflows/) | CI, CodeQL, dependency review and Scorecard on every change; [`release.yml`](.github/workflows/release.yml) publishes signed releases and deploys them to GitHub Pages. |

### Upgrading aibomgen-cli

```bash
cd engine && go get github.com/idlab-discover/aibomgen-cli@<version> && go mod tidy && cd .. && make test build
```

The version shown in the dashboard header comes from the Go build info, so it updates automatically.

### Deployment

The site uses relative asset paths, so it works from any sub-path such as `https://<org>.github.io/aibomgen-cli-dashboard/`. The site deploys from release tags only, see [docs/releasing.md](docs/releasing.md). To turn on deployment once, open the repository's **Settings > Pages** and set **Source** to **GitHub Actions**.

## Maintainers

Maintained by Wiebe Vandendriessche ([@wiebe-vandendriessche](https://github.com/wiebe-vandendriessche)), [DISCOVER: IDLab, Ghent University - imec](https://idlab.ugent.be/research-teams/discover). Contact: [wiebe.vandendriessche@ugent.be](mailto:wiebe.vandendriessche@ugent.be), [LinkedIn](https://www.linkedin.com/in/wiebe-vandendriessche/?locale=en_US). See [MAINTAINERS.md](MAINTAINERS.md). For questions, open an issue; report security issues privately as described in [SECURITY.md](SECURITY.md).

## License

This project is licensed under the terms described in the [LICENSE](./LICENSE) file.

## Acknowledgements

This work has been partially supported by the [CRACY project](https://cra-cy.eu/), funded by the European Union’s Digital Europe Programme under grant agreement No 101190492.
