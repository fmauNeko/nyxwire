# @nyxwire/css

## 0.1.3

### Patch Changes

- @nyxwire/palette@0.1.3

## 0.1.2

### Patch Changes

- 22f716f: The element defaults hold up under Tailwind's preflight, which loads into the same `base` layer before them. They sat inside `:where()`, so preflight's element selectors won: with `@nyxwire/tailwind`, a bare `h1` rendered at body size, links lost their color and underline, and prose headings lost their sizes. Element selectors now carry type specificity, so these defaults win on source order and any class still beats them. Tailwind apps also get Nyxwire's line height (`--nw-leading-normal`), two-space tabs, `strong` at weight 600, code at 0.875em and Nyxwire's focus ring in Firefox, as plain-CSS pages already did.
- 6d3f1f0: The `nyxwire` agent skill points agents to the hosted MCP server at https://nyxwire.dissidence.ovh/mcp, next to `npx @nyxwire/cli mcp`.
- 7f80f0d: The `nyxwire` agent skill sends agents to the install guide, https://nyxwire.dissidence.ovh/install.md, to add Nyxwire to a project, and to the CHECK FIRST line of the AGENTS.md index after an upgrade.
- @nyxwire/palette@0.1.2

## 0.1.1

### Patch Changes

- @nyxwire/palette@0.1.1
