# Security Policy

## Supported Versions

The project is maintained on the `main` branch and through the latest tagged release. The live site on GitHub Pages always runs the latest release.

| Version | Supported |
| --- | --- |
| Latest release | Yes |
| `main` | Best effort |
| Older releases | No |

## Scope

The dashboard is a static site. All processing runs in your browser: [aibomgen-cli](https://github.com/idlab-discover/aibomgen-cli) is compiled to WebAssembly and runs in a Web Worker.

- BOM files you open are never uploaded anywhere.
- Model and dataset metadata, and Hugging Face security scan results, are fetched straight from your browser to the Hugging Face Hub, or to the endpoint you set.
- An optional Hugging Face token is kept in memory, or in session storage if you choose to remember it, and is only sent to that endpoint.

In scope: anything that breaks these guarantees (for example a script injection, a token leak or a file being sent to a third party), the release pipeline and its signatures, and the GitHub Actions workflows in this repository.

Bugs in the AIBOM logic itself usually belong to [aibomgen-cli](https://github.com/idlab-discover/aibomgen-cli/security/policy). If you are unsure, report it here and we will forward it.

## Reporting a Vulnerability

Please do not open public GitHub issues for suspected security vulnerabilities.

Report it privately via GitHub's private vulnerability reporting: <https://github.com/CRA-tools/aibomgen-cli-dashboard/security/advisories/new>. Include:

- a clear description of the issue
- affected versions or commits
- reproduction steps or a proof of concept
- impact assessment if known
- any suggested remediation

If private reporting is not available, contact the maintainers listed in [MAINTAINERS.md](MAINTAINERS.md) privately before disclosing details publicly.

## Response Expectations

Maintainers will aim to:

- acknowledge the report within 5 business days
- confirm whether the issue is in scope
- provide status updates as investigation progresses
- coordinate disclosure after a fix is available when appropriate

## Disclosure Guidelines

Please allow time for investigation and remediation before public disclosure. Once a fix is available, maintainers may publish release notes or an advisory describing the impact and remediation guidance.

## Verifying a Release

Every release ships a CycloneDX SBOM, a `checksums.txt` signed keylessly with Sigstore cosign, and a GitHub build provenance attestation. See [docs/releasing.md](docs/releasing.md#verifying-a-release).
