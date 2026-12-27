# Project guidelines

## Architecture

- Follow the [design decisions](knowledge/index.md) and [implementation design](docs/implementation.md).
- Keep proof computation entirely in the browser.
- Keep search and translation behind the replaceable `ProofEngine` interface.
- Keep proof checking independent of proof search.

## Development

- Use mise with Node.js 24, pnpm 12, and TypeScript 7 or later. Keep the pnpm version in `mise.toml` aligned with `package.json`.
- Add regression tests for behavioral changes.
- Run `pnpm check` before committing.
- Run `pnpm build` when changes affect the deployed application.
- Commit changes in logical units.
- Start each change on a branch from `origin/main`. Open a pull request against `main` and wait for CI to pass before merging.
- Use the [pull request template](.github/pull_request_template.md) and report actual verification results.

## Documentation

- Keep English as the default language and maintain Japanese translations.
- Update the OKF v0.3 knowledge base when design decisions change.

## Skills

- Use `verify-proof` for changes to proof search, translation, checking, or optimization.
- Use `maintain-knowledge` for changes to design decisions and documentation.
