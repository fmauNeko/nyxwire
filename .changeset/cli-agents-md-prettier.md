---
'@nyxwire/cli': patch
---

`agents-md` writes blank lines around the index, the shape Prettier gives Markdown, so formatting `AGENTS.md` no longer makes the next run report the block as outdated and rewrite it.
