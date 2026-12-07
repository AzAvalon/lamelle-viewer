# lamelle-viewer

A whole-slide image viewer that runs in the browser. It opens slides from your own files or
from a URL, and nothing is uploaded: the slide is read where it is.

It is built with [Vue](https://vuejs.org/) and [deck.gl](https://deck.gl/). The slides are read
by [lamelle](https://github.com/AzAvalon/lamelle), compiled to WebAssembly. lamelle reads every
format it supports: Aperio SVS, Hamamatsu NDPI, MIRAX, DICOM, Philips, Zeiss CZI and more.

The site: https://azavalon.github.io/lamelle-viewer/

## Use it

- **Open files** or **Open folder**. A slide of several files (MIRAX, VSI, a DICOM series)
  needs its folder. If the folder holds several slides, type the main file's name.
- **Drop** files or a folder anywhere on the page.
- **Open URL**: a slide on a server that answers range requests, such as a public bucket or a
  presigned S3 URL. The server must allow the site's origin (CORS). A `.json` URL is a manifest
  of a slide's files: `{ "path": "s.mrxs", "files": { "s.mrxs": "url", ... } }`.
- **A link**: `…/lamelle-viewer/?url=<slide URL>`. Put `url=` last: it takes the rest of the
  address, so a presigned URL can be pasted as it is. `#url=` works too, and the browser never
  sends it to the server. The page shows URLs without their query, where presigned URLs keep
  their credentials.

Scroll or pinch to zoom, drag to pan. Click the overview in the corner to jump there.

## Run it locally

You need Node 24 and pnpm (`corepack enable`).

lamelle is not on npm yet. Build its browser package in a lamelle checkout, then copy it here:

```sh
# in a lamelle checkout (needs Rust, the wasm32-unknown-unknown target, wasm-bindgen-cli, clang)
make wasm-build
node lamelle-wasm/npm/pack.mjs          # writes target/npm/lamelle

# here
pnpm lamelle:local ../lamelle/target/npm/lamelle
pnpm install
pnpm dev
```

`pnpm lamelle:local` copies the package to `.lamelle/`, which `package.json` points to. Once
lamelle is on npm, `package.json` depends on its version instead, and `.lamelle/`,
`.lamelle-ref`, `scripts/lamelle-local.mjs` and `.github/actions/lamelle` go.

Other commands: `pnpm build` (the site in `dist/`), `pnpm preview`, `pnpm test`, `pnpm lint`,
`pnpm type-check`, `pnpm format`.

## How it works

- `src/lib/slide.ts` starts one lamelle engine (`createEngine`) and opens a slide with it
  (`engine.open`), with its Deep Zoom pyramid (`slide.deepZoom()`). lamelle reads it in a few
  Web Workers, so the page stays responsive.
- `src/components/SlideViewer.vue` shows the slide with deck.gl. An `OrthographicView` has one
  world unit per pixel of the slide at full resolution. A `TileLayer` asks lamelle for the Deep
  Zoom tiles it needs (`deepZoom.tile`) and draws each one with a `BitmapLayer`. When deck.gl no
  longer needs a tile, it aborts the request, and lamelle drops the read.
- `src/lib/deepzoom.ts` maps deck.gl's tiles to Deep Zoom's levels and places each tile, its
  overlap included.
- The other components show the slide's information, its associated images (label, macro), an
  overview and a scale bar.

## Deploy

`pages.yml` builds the site on every pull request and deploys it to GitHub Pages from `main`.
Until lamelle is on npm, CI builds lamelle's package from
[AzAvalon/lamelle](https://github.com/AzAvalon/lamelle) at the commit in `.lamelle-ref`
(`.github/actions/lamelle`).

`ci.yml` runs the pre-commit hooks, the linter, the type check and the unit tests.
`release.yml` runs semantic-release on `main`: a tag and a GitHub release with notes.

## Licence

MIT or Apache-2.0, at your option: [LICENSE-MIT](LICENSE-MIT), [LICENSE-APACHE](LICENSE-APACHE).
