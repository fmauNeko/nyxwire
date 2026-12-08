---
'@nyxwire/cli': patch
---

The `agents-md` block lists the versions it indexes and tells agents to compare them with the installed packages before their first Nyxwire task, and to run its command again when they differ, as after a Renovate update. The paths in the block and that command are relative to the file that holds it, so `--cwd apps/web --file ../../AGENTS.md` indexes a workspace package from the root `AGENTS.md`. The foundations stay listed when `@nyxwire/cli`, which ships none, is installed next to the other packages.
