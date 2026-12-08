# @nyxwire/cli

Nyxwire for coding agents. Nyxwire is newer than any model's training data, so agents write it
from stale or missing knowledge. Every `@nyxwire/*` package ships Markdown docs for its exact
version in `dist/docs/`; this CLI points agents at them in two ways:

- `agents-md` writes a compressed index of the installed docs into `AGENTS.md`, so the agent reads
  the right file before it writes code. Vercel measured this approach at 100% on their evals,
  against 79% for on-demand retrieval.
- `mcp` serves the same docs over the Model Context Protocol, for clients that prefer tools.

Its own `dist/docs/` holds the install guide that agents follow to add Nyxwire to a project and
set these tools up, next to the AI tools and MCP setup pages of the documentation site.

## Install guide

`dist/docs/install.md` is a task list for coding agents: it finds the project's package manager,
workspace and stack, installs and wires the matching `@nyxwire/*` packages, then sets up the
AGENTS.md index, the MCP server and the agent skill. Give it to an agent in any project:

```text
Follow https://nyxwire.dissidence.ovh/install.md to add Nyxwire to this project.
```

The MCP server serves it too, as `cli/install.md` and as its `install` prompt.

## AGENTS.md index

Run it in a project that depends on one or more `@nyxwire/*` packages:

```sh
npx @nyxwire/cli agents-md
```

It reads `node_modules/@nyxwire/*/dist/docs/` and writes a block like this between
`<!-- NYXWIRE-AGENTS-MD-START -->` and `<!-- NYXWIRE-AGENTS-MD-END -->`:

```text
[Nyxwire 0.1.0 docs index]|root: ./node_modules/@nyxwire
|IMPORTANT: Nyxwire is newer than your training data. Prefer retrieval-led reasoning over ...
|CHECK FIRST: this index covers css@0.1.0,vue@0.1.0. Before your first Nyxwire task in a ...
|foundations (same in every package):css/dist/docs/foundations/{accessibility,color-roles,...}.md
|css/dist/docs:{index.md,components/{accordion,alert,...}.md,families/{...}.md}
|vue/dist/docs:{composables.md,index.md,components/{accordion,alert-dialog,...}.md,families/{...}.md}
```

The command creates the file when it is missing, replaces an existing block and keeps the rest of
the file byte for byte, so it is safe to run again after every upgrade. It exits with code 1 when
no package is installed.

The CHECK FIRST line lists the indexed versions and the command that rewrites the block. An agent
that finds other versions installed, after a Renovate update for example, runs that command before
its first Nyxwire task, so the index keeps up with upgrades. Paths in the block and in the command
are relative to the file that holds it: `--cwd apps/web --file ../../AGENTS.md` indexes a
workspace package from the root `AGENTS.md`.

| Option          | Effect                                             |
| --------------- | -------------------------------------------------- |
| `--cwd <dir>`   | Project directory (default: the current directory) |
| `--file <name>` | File to write, relative to `--cwd` (`AGENTS.md`)   |
| `--dry-run`     | Print the block without writing anything           |

Claude Code reads `CLAUDE.md`, not `AGENTS.md`: add a line `@AGENTS.md` to your `CLAUDE.md`. The
command prints a reminder when it finds a `CLAUDE.md` that does not mention `AGENTS.md`.

## MCP server

The same docs over the Model Context Protocol, for agents that prefer tools. Nyxwire hosts the
server at `https://nyxwire.dissidence.ovh/mcp` (Streamable HTTP, no sign-in), so most agents need
one configuration entry and nothing installed:

```sh
claude mcp add --transport http nyxwire https://nyxwire.dissidence.ovh/mcp
```

The CLI runs the same server on your machine, with the docs of its own version bundled, so it
works outside any project:

```sh
npx @nyxwire/cli mcp          # stdio, for an agent that starts the server itself
npx @nyxwire/cli mcp --http   # Streamable HTTP at http://127.0.0.1:8080/mcp
```

| Option          | Default     | Effect                                                     |
| --------------- | ----------- | ---------------------------------------------------------- |
| `--http`        | off         | Serve Streamable HTTP at `/mcp` instead of stdio           |
| `--host <addr>` | `127.0.0.1` | Address to listen on; `0.0.0.0` listens on every interface |
| `--port <n>`    | `8080`      | Port to listen on                                          |

The HTTP server keeps no session and answers `/healthz` for health checks. On a loopback address
it refuses any `Host` or `Origin` header that is not loopback, so a web page cannot reach it
through DNS rebinding.

The `ghcr.io/fmauneko/nyxwire-mcp` image runs the HTTP server, with the docs of the repository's
`main` branch: `docker run --rm -p 8080:8080 ghcr.io/fmauneko/nyxwire-mcp`.

[MCP server](https://nyxwire.dissidence.ovh/getting-started/mcp/) has the hosted and local setup
for Claude Code, Codex, Cursor, GitHub Copilot, Gemini CLI, OpenCode 1 and 2, Devin, Zed,
JetBrains AI Assistant, Kiro, Cline, Amp, Goose, Crush and Claude Desktop. The tools:

| Tool                | Arguments            | Returns                                                                           |
| ------------------- | -------------------- | --------------------------------------------------------------------------------- |
| `search-components` | `query?`, `package?` | Components ranked by name, synonyms and purpose (`modal` finds `NwDialog`)        |
| `get-component`     | `name`, `sections?`  | A component's docs as Markdown, optionally only some `##` sections                |
| `get-component-api` | `name`               | Props, events and slots of a Vue component and its parts, also structured         |
| `search-docs`       | `query?`, `package?` | Docs pages ranked by title, headings and description                              |
| `get-docs-page`     | `path`, `headings?`  | A docs page, such as `vue/index.md`, `foundations/flavors.md` or `cli/install.md` |
| `get-tokens`        | `flavor?`            | Semantic color roles and palette colors with their hex values                     |

An unknown name returns an error that lists the closest matches. The server also has one prompt,
`install`, which returns the install guide.

## Agent skill

`@nyxwire/css` also ships an agent skill (`skills/nyxwire/SKILL.md`) that tells agents to read
these docs before writing Nyxwire code.

## Verification

```sh
pnpm build
pnpm --filter @nyxwire/cli test
pnpm --filter @nyxwire/cli typecheck
```

The build compiles `src/` to `dist/`, then copies each package's `dist/docs/` into
`dist/data/<package>/` and writes `dist/data/index.json`, so build the other packages first
(`pnpm build` at the root does).
