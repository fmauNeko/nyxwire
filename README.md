# Nyxwire

An indigo neon design system for web apps: one palette, four flavors, and matching implementations for plain CSS, Tailwind CSS v4, Vue 3, Astro and Starlight. Its signature details are chamfered corners, gradient wire edges, indigo glow, scanlines and a circuit grid, set in Space Grotesk, Inter and Martian Mono.

The documentation is live at [nyxwire.dissidence.ovh](https://nyxwire.dissidence.ovh).

## Flavors

| Flavor             | Mood                         | Base      | Text      | Primary (indigo) |
| ------------------ | ---------------------------- | --------- | --------- | ---------------- |
| Abyss              | Near-black indigo, for HUDs  | `#080720` | `#f0f1f7` | `#848fff`        |
| Nocturne (default) | Deep electric indigo         | `#14093e` | `#f2f3fa` | `#848fff`        |
| Twilight           | Dusky violet-indigo, softest | `#271a4b` | `#f5f4fa` | `#848fff`        |
| Lumen              | Lavender daylight, light     | `#eae6ff` | `#1f0e47` | `#4940d7`        |

Every flavor has 24 colors: 12 neutrals (`crust` to `text`) and 12 accents (indigo, iris, flux, synth, alarm, flare, volt, matrix, circuit, ice, arc, steel). Select a flavor with `data-flavor` on any element, and swap the primary accent with `data-accent`.

## Packages

| Package                                    | What it gives you                                                                                                                                      |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| [`@nyxwire/palette`](packages/palette)     | The colors as TS/JS and JSON (hex, RGB, HSL and OKLCH) and as CSS variables, semantic and syntax role maps, the contrast gate and a preview page       |
| [`@nyxwire/css`](packages/css)             | Tokens, locally bundled fonts, a base layer, typography, motif utilities and 38 framework-free `nw-*` components, HUD panels included                  |
| [`@nyxwire/tailwind`](packages/tailwind)   | A CSS-first Tailwind v4 theme: semantic colors, flavor variants, wire, glass, glow and animation utilities, and `cn()`                                 |
| [`@nyxwire/vue`](packages/vue)             | `Nw*` Vue 3 components on Reka UI in seven families (actions, forms, selection, datetime, color, overlays, navigation), styled with the Tailwind theme |
| [`@nyxwire/astro`](packages/astro)         | An Astro integration with a flash-free flavor runtime (Auto follows the system), a layout and a flavor select                                          |
| [`@nyxwire/starlight`](packages/starlight) | A Starlight plugin that themes every surface, adds a flavor select and per-flavor code themes generated from the palette                               |
| [`@nyxwire/cli`](packages/cli)             | For coding agents: `agents-md` writes an index of the installed packages' docs into `AGENTS.md`, `mcp` serves the docs over MCP                        |

| App                      | What it is                                                              |
| ------------------------ | ----------------------------------------------------------------------- |
| [`apps/docs`](apps/docs) | The documentation site, built with Starlight and themed with the plugin |

## Quick start

Pick the surface you are building. Each package README has the full setup.

**Plain HTML and CSS**

```css
@import '@nyxwire/css';
```

```html
<html data-flavor="nocturne" data-theme="dark">
  <button class="nw-btn nw-btn-solid nw-btn-primary">Deploy</button>
</html>
```

**Tailwind CSS v4** (with `@tailwindcss/vite` or the Tailwind CLI)

```css
@import 'tailwindcss';
@import '@nyxwire/tailwind';
@import '@nyxwire/vue/tailwind.css'; /* only when you use the Vue components */
```

**Vue 3**

```vue
<script setup lang="ts">
import { NwButton, NwFlavorSelect, NwProvider } from '@nyxwire/vue'
</script>

<template>
  <NwProvider>
    <NwFlavorSelect />
    <NwButton intent="primary">Deploy</NwButton>
  </NwProvider>
</template>
```

**Astro and Starlight**

```js
// astro.config.mjs (a plain Astro site)
import { defineConfig } from 'astro/config'
import nyxwire from '@nyxwire/astro'

export default defineConfig({ integrations: [nyxwire()] })
```

```js
// astro.config.mjs (a Starlight site)
import { defineConfig } from 'astro/config'
import starlight from '@astrojs/starlight'
import nyxwireStarlight from '@nyxwire/starlight'

export default defineConfig({
  integrations: [starlight({ title: 'Docs', plugins: [nyxwireStarlight()] })],
})
```

## AI agents

Every package ships Markdown docs for its exact version in `dist/docs/`, generated from the documentation site and from the component types, so coding agents read the API instead of guessing it:

- Give a coding agent [`/install.md`](https://nyxwire.dissidence.ovh/install.md), the install guide: it adds the packages that fit the project and sets up the tools below.
- `npx @nyxwire/cli agents-md` writes an index of the installed packages' docs into `AGENTS.md`, which agents refresh after an upgrade.
- `npx skills add fmauNeko/nyxwire` installs the `nyxwire` agent skill; `npx skills sync` links the copy that ships in `@nyxwire/css`.
- An MCP server serves the docs to agents: hosted at `https://nyxwire.dissidence.ovh/mcp`, or run with `npx @nyxwire/cli mcp`.
- [`/llms.txt`](https://nyxwire.dissidence.ovh/llms.txt) and [`/llms-full.txt`](https://nyxwire.dissidence.ovh/llms-full.txt) serve them to chat assistants.

[AI tools](https://nyxwire.dissidence.ovh/getting-started/ai/) has the details.

## Development

Requirements: Node.js 22.18 or newer and pnpm 12 (pinned in `packageManager`).

```sh
pnpm install
pnpm build          # build every package (palette -> css -> tailwind -> vue, astro, starlight)
pnpm test           # Vitest in every package; Vue tests run in headless Chromium
pnpm typecheck
pnpm check:contrast # the palette contrast, accent-distance and identity gate
```

| Script                                                                                                | Purpose                                                                                       |
| ----------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| `pnpm dev:docs`                                                                                       | Docs site with live reload                                                                    |
| `pnpm dev:vue`                                                                                        | The Vue component showcase (`packages/vue/dev`)                                               |
| `pnpm dev:css`                                                                                        | Rebuild `@nyxwire/css` whenever its sources change, for the demo pages in `packages/css/demo` |
| `pnpm preview`                                                                                        | Regenerate the palette preview, `packages/palette/preview/index.html`                         |
| `pnpm build:docs`                                                                                     | Production build of the docs (run `pnpm build` first)                                         |
| `pnpm build:css`, `pnpm build:tailwind`, `pnpm build:vue`, `pnpm build:astro`, `pnpm build:starlight` | Rebuild one package and the packages it depends on                                            |
| `pnpm format`, `pnpm format:check`                                                                    | Prettier                                                                                      |

The `build:*` scripts take a lock in `.locks/`, so several builds started at the same time write their output one after another. Vue browser tests need Playwright's Chromium once: `pnpm --filter @nyxwire/vue exec playwright install chromium`. The docs build for https://nyxwire.dissidence.ovh; set `SITE_URL` to build them for another host. CI ([`.github/workflows/ci.yaml`](.github/workflows/ci.yaml)) runs these gates, plus `pnpm format:check` and `astro check` on the docs, on every pull request and every push to `main`.

```text
packages/
  palette/    colors, roles, contrast gate, preview page
  css/        tokens, fonts, base, typography, components, demo pages
  tailwind/   Tailwind v4 theme, merge config and demo
  vue/        Vue components, tests and dev showcase
  astro/      Astro integration and components
  starlight/  Starlight plugin
  cli/        @nyxwire/cli: the AGENTS.md index and the MCP server
  agent-docs/ the generator of the docs every package ships for agents (private)
apps/
  docs/       documentation site
deploy/
  nginx.conf  nginx configuration of the container image
  kubernetes/ the site and MCP server workloads with the images CI pins
  ingress/    the same workloads plus a standard Ingress
scripts/
  with-lock.mjs  the lock the build:* scripts take
```

## Porting with Static Bloom

Nyxwire and Static Bloom are sibling design systems with the same layout, and improvements go both ways. `pnpm ports` fetches Static Bloom's `main` into the `static-bloom` git remote, which needs read access to that private repository, then lists the Static Bloom commits to port here and the Nyxwire commits to port there, with the reason recorded for each one that waits:

```sh
pnpm ports           # what to port in both directions, and what waits
pnpm ports --all     # with the ported and skipped commits
git show <sha>       # a Static Bloom commit, once fetched
```

- A commit that ports Static Bloom work names each source commit in a trailer, which is all it needs: `git commit --trailer "Ported-from: fmauNeko/static-bloom@<sha>"`.
- Every other decision about a Static Bloom commit goes in [`ports.json`](ports.json): `pnpm ports todo <sha> <note>`, `defer <sha> <reason>`, `skip <sha> <reason>`, or `ported <sha> <commit>` for a port made without a trailer. It records no Static Bloom commit subjects (`"subjects": false`), since this repository is public. Static Bloom's own `ports.json` holds its decisions about Nyxwire's commits.
- Merges and bots' commits never show up, nor do commits that port work from the other side.

## Releasing

Releases go through [Changesets](https://changesets.dev), and every `@nyxwire/*` package shares one version. Describe a change with `pnpm changeset`. On `main`, the release workflow ([`.github/workflows/release.yaml`](.github/workflows/release.yaml)) opens a "chore(release): version packages" pull request from the pending changesets, and merging it publishes the new version to npm with [trusted publishing](https://docs.npmjs.com/trusted-publishers): no npm token is stored, and every version carries provenance.

npm only accepts a trusted publisher for a package that already exists, so a package's first version is published by hand, from a clean checkout of `main`:

```sh
npm login
pnpm build
pnpm -r publish --access public
npm trust github @nyxwire/<package> --repo fmauNeko/nyxwire --file release.yaml --allow-publish --yes
```

The workflow's publish job waits for the `NPM_TRUSTED_PUBLISHING` repository variable: set it to `true` once every package has been published and trusts the workflow.

## Container image

The [`Dockerfile`](Dockerfile) builds the packages and the docs, and serves the docs from unprivileged nginx on port 8080 ([`deploy/nginx.conf`](deploy/nginx.conf)). The docs are built for https://nyxwire.dissidence.ovh; pass another public URL as `SITE_URL` to serve them from your own host:

```sh
docker build --build-arg SITE_URL=https://nyxwire.example.com -t nyxwire .
docker run --rm -p 8080:8080 nyxwire   # http://localhost:8080
```

Its `mcp` target runs the [MCP server](https://nyxwire.dissidence.ovh/getting-started/mcp/) instead, `nyxwire mcp --http` on Node, also on port 8080. CI publishes it as `ghcr.io/fmauneko/nyxwire-mcp`, so it runs without a build:

```sh
docker run --rm -p 8080:8080 ghcr.io/fmauneko/nyxwire-mcp   # http://localhost:8080/mcp
docker build --target mcp -t nyxwire-mcp .                   # or build it yourself
```

CI ([`.github/workflows/image.yaml`](.github/workflows/image.yaml)) builds both images for amd64 and arm64 on pull requests and on pushes to `main` that change them. On `main` it pushes `ghcr.io/fmauneko/nyxwire:sha-<commit>`, built with the `SITE_URL` repository variable, and the MCP server as `ghcr.io/fmauneko/nyxwire-mcp:sha-<commit>`, which is also tagged `latest`. Then it commits both tags and their digests to [`deploy/kubernetes/kustomization.yaml`](deploy/kubernetes/kustomization.yaml). That commit lands on `main` after each image build, so pull before you push.

## Kubernetes

[`deploy/kubernetes`](deploy/kubernetes) runs the images CI pinned: for the site, a Deployment (two replicas, non-root, read-only root filesystem with `/tmp` on an `emptyDir`, probes on `/healthz`) and a Service on port 80; for the MCP server, `nyxwire-mcp`, the same pair without the `emptyDir`. Point an Argo CD Application at it (`path: deploy/kubernetes`, `targetRevision: main`) and every new pin rolls out on the next sync; to roll back, revert a pin commit. The repository and both GHCR images are public, so neither Argo CD nor the pods need credentials.

It ships no route: add your own next to it (for example as a second source of the same Application) that sends `/mcp` to the `nyxwire-mcp` Service and everything else to `nyxwire`, or use [`deploy/ingress`](deploy/ingress), the same workloads with a standard Ingress that does so. Set your host and TLS Secret in `deploy/ingress/ingress.yaml`, then run `kubectl apply -k deploy/ingress`. nginx and the MCP server listen on IPv4 only; on an IPv6-only or IPv6-first cluster, add `listen [::]:8080;` to `deploy/nginx.conf` and start the MCP server with `--host ::`.

## License

[MIT](LICENSE). The fonts that `@nyxwire/css` bundles (Space Grotesk, Inter and Martian
Mono) are under the SIL Open Font License 1.1; their license texts ship next to them in
`dist/fonts`.
