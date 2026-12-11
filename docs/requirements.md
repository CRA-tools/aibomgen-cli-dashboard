# Requirements

The dashboard lets people try [aibomgen-cli](https://github.com/idlab-discover/aibomgen-cli) without installing it, and shows them the exact command to reuse in their own pipelines. Users are developers and compliance staff preparing AI Bills of Materials, for example for the Cyber Resilience Act.

## Functional requirements

Each tool mirrors one aibomgen-cli v0.3.0 command. The dashboard never offers an option the CLI lacks.

| ID | Requirement | CLI equivalent | Verified by |
| --- | --- | --- | --- |
| F1 | Generate one CycloneDX AIBOM per Hugging Face model ID (`org/name` or `org/name@revision`), optionally without the security scan, as JSON or XML in a chosen spec version. Several BOMs download as a zip. | `generate -m ... [-f] [--spec] [--no-security-scan] [--hf-*]` | `engine/core` tests, `cli.test.ts` |
| F2 | Score the completeness of an AIBOM and list missing required and optional fields, for the model and each dataset. | `completeness` | `engine/core` tests, `completeness-panel.test.tsx`, Playwright smoke |
| F3 | Validate an AIBOM against the CycloneDX schema and bom-ref rules, with `--strict`, `--fail-severity` and `--min-score`, and show each check separately. | `validate` | `engine/core` tests, `cli.test.ts` |
| F4 | Merge one or more AIBOMs into an SBOM, with or without deduplication, keeping vulnerabilities. | `merge --sbom --aibom [--no-deduplicate]` | `engine/core` tests, `cli.test.ts` |
| F5 | Scan the model and dataset components of a BOM with the Hugging Face security scan, and optionally write the findings into the BOM. | `vuln-scan [--enrich]` | `engine/core` tests, `cli.test.ts` |
| F6 | For every result, show the equivalent `aibomgen-cli` command, built from the same options. | all | `cli.test.ts` |
| F7 | Offer bundled example files so every tool can be tried without the user's own BOM. | | Playwright smoke |
| F8 | Explain CLI and GitHub Action usage (CLI/CI page) and common questions (FAQ page). | | Review |

## Non-functional requirements

| ID | Requirement | How it is met |
| --- | --- | --- |
| N1 | **Privacy.** BOM files never leave the browser. Only model IDs and the optional token go to the configured Hugging Face endpoint. | No backend; see [architecture.md](architecture.md#data-flow-and-trust-boundaries) |
| N2 | **Static hosting.** The site runs from any static host and sub-path. | Relative asset paths; deployed to GitHub Pages |
| N3 | **Responsiveness.** Long operations do not freeze the page. | Engine runs in a Web Worker; generate reports progress |
| N4 | **Security.** No third-party scripts; a strict Content Security Policy; signed, attested releases. | [architecture.md](architecture.md), [releasing.md](releasing.md), [SECURITY.md](../SECURITY.md) |
| N5 | **Accessibility.** Keyboard operable, labelled controls, results announced to screen readers, status shown as icon plus text. | Radix/shadcn primitives, `aria-live` result summaries |
| N6 | **Browsers.** Current Chromium, Firefox and Safari with WebAssembly and module workers. | Playwright smoke test on Chromium in CI |
| N7 | **Maintainability.** Upgrading aibomgen-cli is a one-line `go get`. | `engine/core` uses only the public `pkg/aibomgen/*` API |
| N8 | **Quality gates.** Every change passes lint, tests, coverage floors, vulnerability scans and workflow checks before merge. | [testing.md](testing.md) |

## Out of scope

- `scan` (needs a source directory) and `enrich` (interactive) are not in the dashboard yet. They will follow once aibomgen-cli exposes them as a library API.
- Accounts, server-side storage and dark mode.
