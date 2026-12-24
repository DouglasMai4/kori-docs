<p align="center">
  <img src="src/assets/kori-mark.svg" width="72" alt="kori" />
</p>

<h1 align="center">kori docs</h1>

<p align="center">
  Documentation and website for <a href="https://github.com/douglasmai4/kori">Kori</a>, a Go toolkit for net/http.<br />
  <a href="https://kori.douglasmaia.dev.br">kori.douglasmaia.dev.br</a>
</p>

---

Built with [Astro](https://astro.build) and [Starlight](https://starlight.astro.build). English is the default language and Brazilian Portuguese is a full translation.

## Getting started

Requires [Bun](https://bun.sh) and Node.js 22+.

```sh
bun install
bun run dev       # http://localhost:4321
```

| Command           | Action                                                     |
| ----------------- | ---------------------------------------------------------- |
| `bun run dev`     | Start the dev server                                       |
| `bun run build`   | Build to `dist/` (clears the content cache with `--force`) |
| `bun run preview` | Serve the production build locally                         |

Search (Pagefind) only works in production builds. Use `bun run build && bun run preview` to test it.

## Project structure

```text
src/
├── assets/kori-mark.svg       # Logo mark (interim vector)
├── components/
│   ├── landing/               # Landing page, its copy (EN/pt-BR) and code snippets
│   ├── ui/Menu.astro          # Custom dropdown used by the language switcher
│   └── *.astro                # Starlight component overrides (header, title, theme, language)
├── content/
│   ├── docs/                  # English pages
│   │   └── pt-br/             # Portuguese pages (same paths)
│   └── i18n/                  # Starlight UI string overrides
├── icons/                     # Local SVG icons for astro-icon
├── pages/                     # Landing (/ and /pt-br/) and 404
├── styles/
│   ├── tokens.css             # Brand tokens: palette, fonts, easing
│   └── starlight.css          # Starlight theme and layout
├── themes/                    # Syntax highlighting themes (kori-dark, kori-light)
└── i18n.ts                    # Locale list and path helpers
```

## Writing docs

- Every page exists in both languages at the same path: `src/content/docs/guides/testing.md` and `src/content/docs/pt-br/guides/testing.md`.
- Add new pages to the `sidebar` in `astro.config.mjs`. Group labels carry their pt-BR translation.
- Set a `description` in the frontmatter. It is shown under the page title.
- Code samples must match the current Kori API. The reference pages mirror `go doc` output for `kori` and `kori/openapi`.

## Writing release notes

`kori` and `kori/openapi` are versioned separately, so each has its own pages in `release-notes/`, one per minor version (`kori-0-7.md`, `openapi-0-6.md`). The two lists at `/release-notes/`, one per module, are generated from the `release` frontmatter.

- **New minor version:** create the page in both languages and add it at the top of its group in the `sidebar`.
- **New patch:** add it to the end of `release.versions` on the existing page, with a `## v0.7.1` section before "Upgrading". The list links to that heading.

```yaml
release:
  module: kori # or openapi
  versions:
    - version: 0.7.0
      date: 2026-12-12
      summary: One sentence for the list.
```

While a version is not released, leave its `date` out: the pages show "Unreleased" and hide the GitHub link. To keep a page out of production until it ships, set `draft: true` and leave the page out of the `sidebar`. Drafts appear in `bun run dev` and are left out of the production build.

## Design

- Brand and visual rules live in [`DESIGN.md`](DESIGN.md); product context in [`PRODUCT.md`](PRODUCT.md).
- Fonts: Geist and Geist Mono via Fontsource.
- Icons: [Hugeicons](https://hugeicons.com) stroke-rounded via `astro-icon`, rendered as inline SVG at build time:

  ```astro
  ---
  import { Icon } from 'astro-icon/components';
  ---
  <Icon name="hugeicons:arrow-right-02" aria-hidden="true" />
  ```

## Deployment

The site is static and served by Cloudflare Workers (static assets), configured in [`wrangler.jsonc`](wrangler.jsonc). With the repository connected to Workers Builds, every push to `main` runs `bun run build` and `npx wrangler deploy`. The custom domain `kori.douglasmaia.dev.br` is set on the Worker in the Cloudflare dashboard.

To deploy manually:

```sh
bun run build
bunx wrangler deploy
```

## License

MIT
