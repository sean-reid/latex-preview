# latex-preview

Write LaTeX on the left, get a PDF on the right. The whole compiler runs in the browser: a
pdfTeX engine compiled to WebAssembly typesets your document against a TeX Live subset served
from the same origin. Nothing leaves your machine. There is no backend, no account, and no
third-party service; the site is a folder of static files.

## How it works

- The engine is [SwiftLaTeX](https://github.com/SwiftLaTeX/SwiftLaTeX)'s pdfTeX build for
  WebAssembly, vendored under `public/vendor/` and run in a web worker so compiles never block
  the editor.
- Classes, packages, fonts, and the format file come from a self-hosted TeX Live subset under
  `public/texlive/` (about 31 MB). The worker fetches files on demand and caches them, so later
  compiles only touch what changed.
- Cross-references need more than one pass: `\ref`, tables of contents, and `lastpage` resolve
  from the previous run's aux files. The compile loop reruns pdfTeX while the log asks for it,
  capped at three passes, the same policy as latexmk.
- Missing packages are real 404s from the static host, which the engine caches as absent instead
  of retrying on every compile.

## Supported packages

A package is supported when its probe document in `scripts/probes.mjs` compiles inside the real
engine against the checked-in TeX tree. The current set:

- Classes: `article`, `report`, `book`, `letter`
- Math: `amsmath`, `amssymb`, `amsfonts`, `amsthm`, `mathtools`, `bm`, `amscd`, `mathrsfs`,
  `dsfont`, `nicefrac`
- Physics: `physics`, `braket`, `siunitx` (the v2 series), `cancel`, `slashed`, `tensor`
- Layout: `geometry`, `fancyhdr`, `setspace`, `parskip`, `multicol`, `lastpage`, `titlesec`
- Tables: `array`, `booktabs`, `longtable`, `multirow`, `tabularx`, `colortbl`
- Floats: `float`, `caption`, `subcaption`, `wrapfig`
- Graphics and color: `graphicx`, `xcolor`
- Text: `enumitem`, `url`, `verbatim`, `xspace`, `textcomp`, `listings`
- Algorithms: `algorithm`, `algpseudocode`
- Fonts and typography: `lmodern`, `microtype`
- References: `hyperref`, `natbib`, `cleveref`

## Known limits

- One `.tex` file per document. There is no file tree, so `\input`, `\include`, and
  `\includegraphics` of external files have nothing to point at. `graphicx` still works for box
  transforms (`\rotatebox`, `\scalebox`, `\resizebox`).
- No BibTeX or biber. A manual `thebibliography` environment works, including `natbib` citation
  commands.
- No TikZ.
- No shell escape, by construction: the engine has no shell.
- Packages are version-pinned to match the engine's 2020 LaTeX format (see
  `scripts/fetch-tl2020.mjs`). Current package releases often assume kernel features the 2020
  format lacks, so the tree deliberately holds contemporaneous versions.

## Development

Node 22 or newer and pnpm 10.

```sh
pnpm install
pnpm dev        # vite dev server
pnpm build      # typecheck + production build into dist/
pnpm preview    # serve the production build locally
pnpm typecheck
pnpm lint       # eslint + prettier --check
pnpm format
pnpm test       # vitest unit tests
```

End-to-end tests drive the real engine in Chromium:

```sh
pnpm exec playwright install --with-deps chromium
pnpm test:e2e
```

## Extending the package set

1. Add a probe document for the package to `scripts/probes.mjs`. Make it exercise the package
   the way real documents do, not a bare `\usepackage`.
2. Run `pnpm texlive:harvest` on a machine with a TeX installation. It builds the site, drives
   the engine through every probe, resolves each newly requested file through `kpsewhich`, and
   copies it into `public/texlive/`.
3. Commit the new files under `public/texlive/` together with the probe.

A short list of packages is fetched from the TeX Live 2020 historic archive instead of the local
tree, because their current releases need a newer kernel than the engine's format provides. CI
runs `node scripts/harvest-texlive.mjs --verify` on every push, which replays all probes against
the checked-in subset alone, so an incomplete harvest fails the build rather than production.

## Deployment

The build output in `dist/` is plain static files; any static host works. A GitHub Pages
workflow is included (`.github/workflows/deploy.yml`) and the build uses relative asset paths,
so serving from a project subpath is fine.

One requirement: missing files must return real 404s. The engine probes for optional TeX files
and caches the response, so do not enable SPA fallbacks that answer every path with
`index.html`.

## Licensing

The code in this repository is MIT licensed (see `LICENSE`).

Two vendored components carry their own licenses:

- The SwiftLaTeX pdfTeX engine under `public/vendor/` is EPL-2.0 (or GPL-2.0 with the Classpath
  exception). See `public/vendor/swiftlatex.LICENSE.txt`, which also documents the two local
  patches applied to the JS wrapper.
- The TeX Live files under `public/texlive/` are a subset of
  [TeX Live](https://tug.org/texlive/) and keep their upstream licenses, chiefly the LaTeX
  Project Public License and the Knuth License. One file is local: `expl3.sty` is a stub that
  declares the L3 layer the engine's format already preloads, because upstream loaders refuse
  any kernel date other than their own.
