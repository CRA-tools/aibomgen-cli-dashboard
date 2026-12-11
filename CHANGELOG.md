# Changelog

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/). Each release names the aibomgen-cli version it embeds.

## [Unreleased]

## [0.1.0]

First versioned release. Embeds aibomgen-cli v0.3.0.

### Added

- Generate, Completeness, Validate, Merge and Vulnerability Scan panels, running aibomgen-cli compiled to WebAssembly in the browser.
- CLI/CI page with equivalent `aibomgen-cli` commands and GitHub Action examples, and an FAQ page.
- Security policy, maintainers, contributing guide and issue templates.
- Vitest unit and component tests, a Playwright smoke test, and Go fuzz tests for the engine.
- CI with linting, tests, govulncheck, CodeQL, dependency review, zizmor and OpenSSF Scorecard.
- Signed releases with a CycloneDX SBOM, a cosign signature and build provenance; GitHub Pages deploys from releases only.
- Requirements, architecture, engine API, testing and release documentation in `docs/`.

[Unreleased]: https://github.com/CRA-tools/AIBoMGen-cli-dashboard/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/CRA-tools/AIBoMGen-cli-dashboard/releases/tag/v0.1.0
