# Contributing to the AIBoMGen CLI Dashboard

Thanks for contributing.

## Before You Start

- Check existing issues and pull requests before starting work.
- For larger changes, open an issue first so the approach can be discussed before implementation.
- Keep changes focused. Avoid mixing refactors with feature work unless they are directly related.
- Report security issues privately, see [SECURITY.md](SECURITY.md).

## Development Setup

Requirements: Go (version in [`engine/go.mod`](engine/go.mod)), Node.js 26 (LTS), `make`.

```bash
make dev      # build the WebAssembly engine, then start Vite on http://localhost:5173
make test     # Go engine tests and web unit tests
make build    # production build in web/dist
```

See [docs/architecture.md](docs/architecture.md) for how the pieces fit together and [docs/testing.md](docs/testing.md) for the test layers.

## Contribution Guidelines

- Add or update tests for behaviour changes.
- The dashboard mirrors aibomgen-cli. Never offer an option the CLI lacks; build CLI commands shown to users with the helpers in [`web/src/lib/cli.ts`](web/src/lib/cli.ts).
- Use theme tokens from `web/src/index.css`, not hex values or raw Tailwind palette colours.
- Update `README.md` and `docs/` when user-facing behaviour or the engine API changes.
- Give the pull request a title that says what changed for users: it becomes a line in the release notes.

## Pull Request Checklist

CI runs all of these; running them locally first saves round-trips.

```bash
make test
make build
cd web && npm run lint && npm run test:e2e
cd engine && go vet ./... && golangci-lint run
```

UI copy and style checks (both must print nothing outside `web/src/components/ui/`):

```bash
grep -rnE "#[0-9a-fA-F]{6}|(emerald|amber|red|orange|yellow|blue|green)-[0-9]|text-white|bg-white|text-base|text-\[" web/src --include=*.tsx
grep -rnE "—|–|·|→|…" web/src
```

## Commit Messages

Clear, descriptive commit messages are preferred. [Conventional commits](https://www.conventionalcommits.org/) are welcome but not required.

## Code Review

Every change to `main` goes through a pull request reviewed by a [maintainer](MAINTAINERS.md). Reviews focus on correctness, CLI parity, tests, accessibility and documentation.

## Releases

See [docs/releasing.md](docs/releasing.md).
