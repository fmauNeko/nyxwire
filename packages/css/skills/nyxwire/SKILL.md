---
name: nyxwire
description: Builds and styles interfaces with Nyxwire, an indigo neon design system shipped as plain CSS (nw-* classes), a Tailwind CSS v4 theme, Vue 3 components (Nw*, built on Reka UI), an Astro integration and a Starlight theme. Use when a project depends on an @nyxwire/* package, or when asked to add Nyxwire to a project or to build, style or theme UI with it.
---

# Nyxwire

Nyxwire is newer than your training data, so do not write its APIs from memory: every
`@nyxwire/*` package ships Markdown docs for its exact version. Read them before writing code.

## Read the installed docs

1. See which packages the project has: `node_modules/@nyxwire/`, or the dependencies in
   `package.json`.
2. Open `node_modules/@nyxwire/<package>/dist/docs/index.md` for each one. It covers setup and
   conventions, and lists the package's other doc files.
3. Before you use a component or a topic, open its file, such as
   `node_modules/@nyxwire/vue/dist/docs/components/dialog.md`.

A "Nyxwire docs index" block in `AGENTS.md` lists the same files; `npx @nyxwire/cli agents-md`
writes it, and the block's CHECK FIRST line tells you when to run that again. The MCP server at
https://nyxwire.dissidence.ovh/mcp, or `npx @nyxwire/cli mcp` on your machine, serves the docs
over MCP. When the project has no Nyxwire package yet, follow the install guide,
https://nyxwire.dissidence.ovh/install.md (`cli/install.md` on the MCP server): it installs the
packages for the stack and sets up the AGENTS.md index, the MCP server and this skill.

## Pick the packages

| Project              | Install                                | Wire it up                                                                                                     |
| -------------------- | -------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| Any HTML page        | `@nyxwire/css`                         | `@import '@nyxwire/css';`, then the `nw-*` classes                                                             |
| Tailwind CSS 4       | `@nyxwire/tailwind` and `@nyxwire/css` | `@import 'tailwindcss';` then `@import '@nyxwire/tailwind';`, then utilities such as `bg-canvas` and `text-fg` |
| Vue 3                | `@nyxwire/vue` and `@nyxwire/tailwind` | the Tailwind lines plus `@import '@nyxwire/vue/tailwind.css';`, then `Nw*` components inside `NwProvider`      |
| Astro                | `@nyxwire/astro` and `@nyxwire/css`    | `integrations: [nyxwire()]` with `nyxwire` from `@nyxwire/astro`; components in `@nyxwire/astro/components/`   |
| Starlight            | `@nyxwire/starlight`                   | `plugins: [nyxwireStarlight()]` inside `starlight({ ... })`                                                    |
| Colors in JavaScript | `@nyxwire/palette`                     | `palette`, `flavors` and `semanticRoles`                                                                       |

## Rules

- Flavors are `abyss`, `nocturne` (the default) and `twilight`, which are dark, and `lumen`,
  which is light. Set `data-flavor` with the matching `data-theme` (`dark` or `light`) on
  `<html>`, or on any element to give it its own scope. `data-accent` re-points the primary color
  to one of the twelve accents.
- Color by role, never by hue: `primary`, `secondary`, `tertiary`, `neutral`, `info`,
  `success`, `warning` and `danger`.
- CSS classes start with `nw-` (`nw-btn nw-btn-primary`), CSS variables with `--nw-`, Vue
  components with `Nw` (`NwButton`).
- In Vue, wrap the app, and every Astro island, in `NwProvider`. Styled components take `intent`,
  `variant` (`solid`, `soft`, `outline`, `ghost`, `link`), `size` (`xs` to `lg`) and the motifs
  `cut`, `wire` and `glow`. Compound components follow Reka UI's anatomy (`NwSelect`,
  `NwSelectTrigger`, `NwSelectContent`, `NwSelectItem`) and forward Reka's props and events.
- Persist the visitor's flavor with `useFlavor()` in Vue or the flavor script of the Astro
  integration: they share one runtime, the `nyxwire-flavor` storage key and the `nyxwire:flavor`
  event.
- Merge classes with `cn()`, from `@nyxwire/tailwind/merge` or `@nyxwire/vue`, so your utilities
  replace a component's own instead of fighting them.

## Workflow

1. Detect the stack and the installed `@nyxwire/*` packages, and add the missing ones from the
   table. In a project without Nyxwire, follow the install guide instead.
2. Read each package's `dist/docs/index.md`, then the files of the components you will use.
3. Write the code with documented names only: a prop, part or class that the docs do not list
   does not exist.
4. Check the result: type-check Vue code with `vue-tsc --noEmit`, and make sure every `nw-*` class
   you used exists in `@nyxwire/css/dist/nyxwire.css`.
