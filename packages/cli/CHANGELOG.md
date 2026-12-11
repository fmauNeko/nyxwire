# @nyxwire/cli

## 0.1.3

### Patch Changes

- c4f99c5: The `sections` filter of `get-component`, the `headings` filter of `get-docs-page` and the headings `search-docs` ranks pages on now come from one Markdown parser that skips fenced code. A `##` line in an example no longer starts a section, an outer fence stays open across a shorter fence inside it, an unclosed fence runs to the end of the page, and a last heading without a trailing newline keeps its full name.

## 0.1.2

### Patch Changes

- 6f1d691: `agents-md` writes blank lines around the index, the shape Prettier gives Markdown, so formatting `AGENTS.md` no longer makes the next run report the block as outdated and rewrite it.
- 3717b21: The `agents-md` block lists the versions it indexes and tells agents to compare them with the installed packages before their first Nyxwire task, and to run its command again when they differ, as after a Renovate update. The paths in the block and that command are relative to the file that holds it, so `--cwd apps/web --file ../../AGENTS.md` indexes a workspace package from the root `AGENTS.md`. The foundations stay listed when `@nyxwire/cli`, which ships none, is installed next to the other packages.
- 1568117: `@nyxwire/cli` ships an install guide for coding agents, `dist/docs/install.md`, next to the AI tools and MCP server pages of the docs site. An agent that follows it installs the Nyxwire packages that fit the project's stack where the UI lives, wires them in, and sets up the AGENTS.md index, the MCP server and the agent skill. The MCP server finds these pages with `search-docs`, reads them with `get-docs-page` (`cli/install.md`), points to the guide in its instructions, and returns it as its new `install` prompt. The docs site serves the guide at https://nyxwire.dissidence.ovh/install.md.
- ce83f38: `nyxwire mcp --http` serves the MCP server over Streamable HTTP at `/mcp` (`--host`, default `127.0.0.1`; `--port`, default `8080`), for clients that connect to a URL. A hosted instance runs at https://nyxwire.dissidence.ovh/mcp.

## 0.1.1

No changes in this release.
