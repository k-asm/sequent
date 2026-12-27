# LK and LJ Proof Tree Generator

English · [日本語](README.ja.md)

Enter a propositional sequent to generate a proof tree in LK or LJ. This static web app searches for proofs, translates and checks derivations, saves records, and renders diagrams in your browser.

## Development

Install [mise](https://mise.jdx.dev/getting-started.html) and activate it in your shell. From the repository root, install the latest stable Node.js 24 release and the pnpm version specified in `mise.toml`.

```sh
mise install node@24
mise install pnpm
pnpm install --frozen-lockfile
pnpm check
pnpm build
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

Open [localhost:8000](http://127.0.0.1:8000/) in your browser. Serve the contents of `dist/`.

When Node.js publishes a security fix, rerun `mise install node@24` and check `node --version`. Mise can reuse an older installed 24.x release. CI fetches the latest 24.x release on every run and logs both tool versions.

## Pull requests

Start from `origin/main` on a feature branch and open a pull request against `main`. Wait for **CI / Check and build** to pass before merging. CI runs `pnpm check` and a production build on pull requests and pushes to `main`. Dependabot opens pull requests only for security updates through the repository settings.

## Production build

After a push to `main`, GitHub Actions checks and builds the site, then publishes `dist/` to GitHub Pages on success. The site has [English](https://k-asm.github.io/sequent/) and [Japanese](https://k-asm.github.io/sequent/ja/) pages. Set the public base URL with a trailing slash to generate asset paths, canonical URLs, and hreflang links.

```sh
SITE_URL=https://k-asm.github.io/sequent/ pnpm build
```

## Input and output

- Try `⇒ p ∨ ¬p` in LK or `q, (p → q) → r ⇒ r` in LJ. The ASCII form `q, (p -> q) -> r |- r` also works.
- Save a proof as JSON and reopen it to check it again. The app restores the last proof from IndexedDB in the same browser.
- Download JSON or SVG. Use the button in the upper right of the diagram to copy the TeX `prooftree` environment. Add `\usepackage{bussproofs}` to your document preamble.
- The current limits are 10,000 search states, 10,000 proof nodes during translation, and 2,000 nodes in the expanded tree for rendering. You can still save JSON if the tree exceeds the rendering limit.

[Design decisions (OKF v0.3)](knowledge/index.md) · [Implementation design](docs/implementation.md)

## License

The code and documentation are available under the [MIT License](LICENSE).

For generated proofs, the operator applies [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) to its own rights. This dedication excludes user input and third-party rights.
