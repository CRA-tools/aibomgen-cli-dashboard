# AIBoMGen CLI: Dashboard

A fully static web dashboard for [AIBoMGen CLI](https://github.com/idlab-discover/aibomgen-cli) **v0.3.0**. The CLI's Go library is compiled to WebAssembly and runs in your browser, so the site can be hosted on GitHub Pages with no backend.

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

Requirements: Go 1.27.1 or newer (required by aibomgen-cli v0.3.0), Node.js 24, `make`.

```bash
make dev      # build engine/ to web/public/aibomgen.wasm, then start Vite on http://localhost:5173
make test     # Go tests for the engine (native, no browser)
make build    # production build in web/dist
make preview  # build and serve web/dist
```

### Layout

| Path | Contents |
|---|---|
| [`engine/`](engine/) | Go module compiled to WebAssembly. [`engine/core`](engine/core/) wraps the public `pkg/aibomgen/*` packages of aibomgen-cli behind a JSON API (plain Go, tested natively); [`engine/main.go`](engine/main.go) exposes it to JavaScript as `aibomgenCall(op, requestJSON, onProgress)`. |
| [`web/`](web/) | Vite + React + Tailwind + shadcn/ui single-page app. The engine runs in a Web Worker ([`web/src/engine/`](web/src/engine/)). |
| [`.github/workflows/pages.yml`](.github/workflows/pages.yml) | Tests, builds and deploys `web/dist` to GitHub Pages on every push to `main`. |

### Upgrading aibomgen-cli

```bash
cd engine && go get github.com/idlab-discover/aibomgen-cli@<version> && go mod tidy && cd .. && make test build
```

The version shown in the dashboard header comes from the Go build info, so it updates automatically.

### Deployment

The site uses relative asset paths, so it works from any sub-path such as `https://<org>.github.io/aibomgen-cli-dashboard/`. To turn on deployment once, open the repository's **Settings → Pages** and set **Source** to **GitHub Actions**.

## Contact

For inquiries, feel free to reach out

Maintained by:

Wiebe Vandendriessche  
[wiebe.vandendriessche@ugent.be](mailto:wiebe.vandendriessche@ugent.be)  
[LinkedIn](https://www.linkedin.com/in/wiebe-vandendriessche/?locale=en_US)  
[DISCOVER: IDLab, Ghent University – imec](https://idlab.ugent.be/research-teams/discover).

## License

This project is licensed under the terms described in the [LICENSE](./LICENSE) file.

## Acknowledgements

This work has been partially supported by the [CRACY project](https://cra-cy.eu/), funded by the European Union’s Digital Europe Programme under grant agreement No 101190492.
