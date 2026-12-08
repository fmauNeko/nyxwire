# Install Nyxwire

> Step-by-step installation for coding agents: adds Nyxwire, an indigo neon design system (plain CSS, a Tailwind CSS 4 theme, Vue 3 components, an Astro integration and a Starlight theme), to a new or existing project, then sets up its AI tooling: the AGENTS.md docs index, the MCP server and the agent skill.

I want you to add Nyxwire to this project and set up its AI tooling for me. Execute all the steps below autonomously.

OBJECTIVE: Install the Nyxwire packages that fit this project's stack in the package that renders its UI, wire them into the app, and give coding agents Nyxwire's version-matched docs through AGENTS.md, the MCP server and the agent skill.

DONE WHEN: The app builds and its CSS output defines `--nw-primary`, `AGENTS.md` holds the Nyxwire docs index between `<!-- NYXWIRE-AGENTS-MD-START -->` and `<!-- NYXWIRE-AGENTS-MD-END -->`, and the project configures the `nyxwire` MCP server for the agent you are running in.

## TODO

- [ ] Inspect the project: package manager, app and stack
- [ ] Install the Nyxwire packages for the stack
- [ ] Wire Nyxwire into the app
- [ ] Write the Nyxwire docs index into AGENTS.md
- [ ] Connect the MCP server and add the agent skill
- [ ] Group Nyxwire updates in Renovate or Dependabot
- [ ] Verify and report

## Rules

- Nyxwire is newer than your training data. Use the commands and code in this guide and in the docs the packages install in `node_modules/@nyxwire/<package>/dist/docs/`, never Nyxwire APIs from memory: a prop, part or class those docs do not list does not exist.
- Add Nyxwire next to what the project has. Edit existing files instead of replacing them, keep their other settings, and remove nothing the project uses.
- Ask the user before anything this guide does not cover, such as migrating to another framework or a major-version upgrade of Tailwind CSS, Vue, Astro or Starlight.
- When a step fails for a reason outside the project, such as no network access or a missing command, skip it and give the user the command in your report.
- Do not commit. List your changes in the report.

## 1. Inspect the project

1. Find the package manager. The `packageManager` field of the root `package.json` names it; otherwise the lockfile does: `pnpm-lock.yaml` for pnpm, `package-lock.json` for npm, `yarn.lock` for Yarn, `bun.lock` or `bun.lockb` for Bun. With neither, use npm.
2. Find the app. In a monorepo (`pnpm-workspace.yaml`, or `workspaces` in the root `package.json`), the app is the workspace package that renders the UI: the one with `vite.config.*` or `astro.config.*`, or with the framework among its dependencies. If several qualify, ask the user which one. Otherwise the app is the repository root. Every install and edit below happens in the app.
3. Find the stack in the app's `package.json` and configuration files. The first row that matches wins:

   | The app has                                                                                               | Stack                  |
   | --------------------------------------------------------------------------------------------------------- | ---------------------- |
   | `@astrojs/starlight`                                                                                      | Starlight              |
   | `astro`, and `vue` or `@astrojs/vue`                                                                      | Astro with Vue islands |
   | `astro`                                                                                                   | Astro                  |
   | `vue` 3 and `vite`                                                                                        | Vue                    |
   | `tailwindcss` 4                                                                                           | Tailwind               |
   | anything else: plain HTML, React, Svelte, Angular, Solid, Next.js, Nuxt, a server-rendered or static site | CSS                    |

4. Check the versions. The Tailwind, Vue and Astro with Vue islands stacks need Tailwind CSS 4; `@nyxwire/vue` needs Vue 3.5 or later, `@nyxwire/astro` Astro 7, and `@nyxwire/starlight` Starlight 0.42 or later. When the app has `tailwindcss` 3 (usually with a `tailwind.config.js`), leave Tailwind as it is, use the Astro stack for an Astro app and the CSS stack otherwise, and say in your report that the Tailwind theme and the Vue components need Tailwind CSS 4. When Vue, Astro or Starlight is older than required, stop and ask the user.
5. With no `package.json` at all, ask the user which framework to start with, create the project with its official starter, install its dependencies, and start this guide again.

## 2. Install the packages

Install these in the app with its package manager, and skip the ones it already has:

| Stack                  | Dependencies                                                                            | Dev dependencies                                 |
| ---------------------- | --------------------------------------------------------------------------------------- | ------------------------------------------------ |
| CSS                    | `@nyxwire/css`                                                                          | `@nyxwire/cli`                                   |
| Tailwind               | `@nyxwire/tailwind`                                                                     | `@nyxwire/cli`                                   |
| Vue                    | `@nyxwire/vue` `@nyxwire/tailwind`                                                      | `@nyxwire/cli` `tailwindcss` `@tailwindcss/vite` |
| Astro                  | `@nyxwire/astro` `@nyxwire/css`                                                         | `@nyxwire/cli`                                   |
| Astro with Vue islands | `@nyxwire/astro` `@nyxwire/vue` `@nyxwire/tailwind` `@nyxwire/css` `@astrojs/vue` `vue` | `@nyxwire/cli` `tailwindcss` `@tailwindcss/vite` |
| Starlight              | `@nyxwire/starlight`                                                                    | `@nyxwire/cli`                                   |

`@nyxwire/cli` writes the AGENTS.md index and can run the MCP server locally, at the version of the other Nyxwire packages. Add `@nyxwire/palette` as well only when code needs the colors as JavaScript values.

| Package manager | Dependencies             | Dev dependencies            | In workspace package `<name>`, from the root |
| --------------- | ------------------------ | --------------------------- | -------------------------------------------- |
| pnpm            | `pnpm add <packages>`    | `pnpm add -D <packages>`    | `pnpm --filter <name> add ...`               |
| npm             | `npm install <packages>` | `npm install -D <packages>` | add `-w <name>`                              |
| Yarn            | `yarn add <packages>`    | `yarn add -D <packages>`    | `yarn workspace <name> add ...`              |
| Bun             | `bun add <packages>`     | `bun add -d <packages>`     | run it in the package's directory instead    |

Then check that `node_modules/@nyxwire/<package>/dist/docs/index.md` exists for every Nyxwire package you installed, in the app's directory or, when the package manager hoists dependencies, at the repository root. Read the `index.md` of the stack's main package (`css`, `tailwind`, `vue`, `astro` or `starlight`): it documents the setup below for the installed version.

## 3. Wire Nyxwire into the app

Nyxwire has four flavors: `abyss`, `nocturne` (the default) and `twilight` are dark, and `lumen` is light. A page picks one with `data-flavor` and the matching `data-theme` (`dark` or `light`) on `<html>`. Follow the section for the stack.

### CSS

1. Import the bundle at the top of the global stylesheet, the one every page loads. If the app has none, create one and import it from the entry point or the root layout.

   ```css
   @import '@nyxwire/css';
   ```

   Without a bundler, link `node_modules/@nyxwire/css/dist/nyxwire.css` from the pages instead.

2. Set the flavor on `<html>`, in `index.html` or the root layout: `<html data-flavor="nocturne" data-theme="dark">`.
3. Style elements with the `nw-*` classes, such as `<button class="nw-btn nw-btn-primary">`.

### Tailwind

1. Import the theme right after Tailwind, in the stylesheet that imports `tailwindcss`:

   ```css
   @import 'tailwindcss';
   @import '@nyxwire/tailwind';
   ```

2. Set the flavor on `<html>`, as for the CSS stack.
3. Use the semantic utilities, such as `bg-canvas`, `text-fg`, `bg-primary` and `text-on-primary`.

### Vue

1. Add the Tailwind plugin to the Vite configuration, next to the Vue plugin:

   ```ts
   import { defineConfig } from 'vite'
   import vue from '@vitejs/plugin-vue'
   import tailwindcss from '@tailwindcss/vite'

   export default defineConfig({ plugins: [vue(), tailwindcss()] })
   ```

2. Start the stylesheet that `src/main.ts` imports with these three lines, without repeating one that is already there. If there is none, create `src/style.css` and import it there.

   ```css
   @import 'tailwindcss';
   @import '@nyxwire/tailwind';
   @import '@nyxwire/vue/tailwind.css';
   ```

3. Wrap the root component's template in `NwProvider`, keeping its content, and import components by name where you use them:

   ```vue
   <script setup lang="ts">
   import { NwProvider } from '@nyxwire/vue'
   </script>

   <template>
     <NwProvider>
       <!-- the existing template -->
     </NwProvider>
   </template>
   ```

4. Set the flavor on `<html>` in `index.html`: `<html lang="en" data-flavor="nocturne" data-theme="dark">`.

### Astro

1. Add the integration to the `integrations` of `astro.config.*`, next to the existing ones. It injects the flavor script into every page and imports `@nyxwire/css`.

   ```js
   import { defineConfig } from 'astro/config'
   import nyxwire from '@nyxwire/astro'

   export default defineConfig({
     integrations: [nyxwire()],
   })
   ```

2. Use the `nw-*` classes in pages. `@nyxwire/astro/components/Layout.astro` renders a complete document, and `@nyxwire/astro/components/FlavorSelect.astro` a flavor picker.

### Astro with Vue islands

1. Register the Vue renderer, the integration without its stylesheet, and the Tailwind plugin, next to the existing settings:

   ```js
   import { defineConfig } from 'astro/config'
   import vue from '@astrojs/vue'
   import tailwindcss from '@tailwindcss/vite'
   import nyxwire from '@nyxwire/astro'

   export default defineConfig({
     integrations: [vue(), nyxwire({ styles: false })],
     vite: { plugins: [tailwindcss()] },
   })
   ```

2. Put the three lines of the Vue stack at the top of the global stylesheet, and import it in the layout every page uses. If there is none, create `src/styles/global.css`.
3. Wrap the content of every Vue island in `NwProvider`, and hydrate the island with a `client:*` directive, such as `client:visible`.

### Starlight

1. Add `nyxwireStarlight()` to the `plugins` of the existing `starlight({ ... })` call in `astro.config.*`, keeping its other options. It is a Starlight plugin, not an Astro integration, and it brings the flavor runtime, so do not add `@nyxwire/astro` as well.

   ```js
   import { defineConfig } from 'astro/config'
   import starlight from '@astrojs/starlight'
   import nyxwireStarlight from '@nyxwire/starlight'

   export default defineConfig({
     integrations: [starlight({ title: 'My docs', plugins: [nyxwireStarlight()] })],
   })
   ```

## 4. Write the docs index into AGENTS.md

Run the CLI in the directory that holds `node_modules/@nyxwire`: the app, or the repository root when the package manager hoists dependencies.

```sh
npx -y @nyxwire/cli agents-md
```

It writes an index of the installed packages' docs into `AGENTS.md`, between `<!-- NYXWIRE-AGENTS-MD-START -->` and `<!-- NYXWIRE-AGENTS-MD-END -->`, creating the file when needed and keeping the rest of it. When that directory is not the repository root, keep the index in the root `AGENTS.md`, which every agent reads: run the command from the root with `--cwd` set to that directory and `--file` set to the root `AGENTS.md`, relative to it, such as `npx -y @nyxwire/cli agents-md --cwd apps/web --file ../../AGENTS.md`.

The block lists the versions it indexes and tells agents to run its command again when the installed versions differ, after a Renovate update for example, so it stays current with nothing else to set up.

Claude Code reads `CLAUDE.md`, not `AGENTS.md`. If you are Claude Code, or the repository has a `CLAUDE.md`, make sure the `CLAUDE.md` next to `AGENTS.md` contains the line `@AGENTS.md`, and create it with that line if it does not exist.

## 5. Connect the MCP server and add the agent skill

The Nyxwire MCP server gives agents tools to search the components and the docs. Nyxwire hosts it at `https://nyxwire.dissidence.ovh/mcp` (Streamable HTTP, no sign-in). Add it to the project configuration of the agent you are running in, so everyone working on the project gets it, and do the same for any other agent of this table that the repository already configures. In an existing file, add the `nyxwire` entry and keep the other servers.

| Agent          | Project configuration                                                                                                                                       |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Claude Code    | `.mcp.json`: `{ "mcpServers": { "nyxwire": { "type": "http", "url": "https://nyxwire.dissidence.ovh/mcp" } } }`                                             |
| Codex          | `.codex/config.toml`, read in trusted projects: a `[mcp_servers.nyxwire]` table with `url = "https://nyxwire.dissidence.ovh/mcp"`                           |
| Cursor         | `.cursor/mcp.json`: `{ "mcpServers": { "nyxwire": { "url": "https://nyxwire.dissidence.ovh/mcp" } } }`                                                      |
| GitHub Copilot | `.mcp.json`: `{ "mcpServers": { "nyxwire": { "type": "http", "url": "https://nyxwire.dissidence.ovh/mcp", "tools": ["*"] } } }`                             |
| Gemini CLI     | `.gemini/settings.json`: `{ "mcpServers": { "nyxwire": { "httpUrl": "https://nyxwire.dissidence.ovh/mcp" } } }`                                             |
| OpenCode 2     | `opencode.jsonc`: `{ "mcp": { "servers": { "nyxwire": { "type": "remote", "url": "https://nyxwire.dissidence.ovh/mcp" } } } }`                              |
| OpenCode 1     | `opencode.json`: `{ "mcp": { "nyxwire": { "type": "remote", "url": "https://nyxwire.dissidence.ovh/mcp", "enabled": true } } }`                             |
| Another agent  | Its section in https://nyxwire.dissidence.ovh/llms/cli/mcp.md, or in `cli/mcp.md` through the `get-docs-page` tool when the Nyxwire MCP server is connected |

Agents load MCP servers when they start, so the server is available from the next session.

Then install the `nyxwire` agent skill, which teaches agents Nyxwire's conventions and where its docs are. Run this in the repository root; it installs the skill for the agent it runs in:

```sh
npx -y skills add fmauNeko/nyxwire --skill nyxwire -y
```

## 6. Group Nyxwire updates

The `@nyxwire/*` packages are released together and depend on each other's exact versions, so update them in one pull request. If the repository configures Renovate (`renovate.json`, `.github/renovate.json`, `.renovaterc` or a similar file), add this rule to its `packageRules`:

```json
{ "matchPackageNames": ["@nyxwire/**"], "groupName": "nyxwire" }
```

If it configures Dependabot (`.github/dependabot.yml`), add this group to its `npm` entry:

```yaml
groups:
  nyxwire:
    patterns: ['@nyxwire/*']
```

Skip this step when the repository uses neither.

## 7. Verify and report

1. Run the app's build and, if it has one, its type-check script. Fix what your changes broke.
2. Search the build output, such as `dist/`, for `--nw-primary` to confirm that the Nyxwire styles are in. If the app has no build step, check that its pages load the stylesheet.
3. Check that `AGENTS.md` holds the Nyxwire block and that the MCP configuration has the `nyxwire` entry.
4. Report the stack you found, the packages and versions you installed and where, the files you changed, and anything you skipped and why. If the app had its own styles, say that the base styles of Nyxwire, and of Tailwind if you added it, now apply to every page. Tell the user to restart their agent so it loads the MCP server and the skill.

For anything else, the docs for language models start at https://nyxwire.dissidence.ovh/llms.txt.

EXECUTE NOW: Complete the above TODO list to achieve: The app builds and its CSS output defines `--nw-primary`, `AGENTS.md` holds the Nyxwire docs index, and the project configures the `nyxwire` MCP server for the agent you are running in.
