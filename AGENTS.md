# Nyxwire

Nyxwire is an indigo neon design system: a pnpm workspace with the `@nyxwire/*` packages and the docs site. [README.md](README.md) lists the commands and the gates CI runs.

## Porting with Static Bloom

Static Bloom is Nyxwire's private sibling, with the same layout under other names (`sb-` and `Sb` prefixes, `@static-bloom/*` packages). Improvements go both ways, and `pnpm ports` tracks them.

1. Run `pnpm ports` when asked to port from Static Bloom, to say what Static Bloom changed, or to say what it lacks from here, and after you land a change Static Bloom could use. It fetches Static Bloom's `main` into the `static-bloom` git remote, which needs read access to that private repository, and lists both directions: the commits to port, with the notes of the reviewed ones, then the deferred ones with their reasons. `pnpm ports --all` adds the ported and skipped commits.
2. Read a Static Bloom commit with `git show <sha>`. Port it in Nyxwire's names and identity, and leave out what is Static Bloom's own: its private registry, its sign-in, its OPEN//77 in-game work and its proprietary license. Run the gates as for any other change.
3. Commit each port with one trailer per source commit: `git commit --trailer "Ported-from: fmauNeko/static-bloom@<full sha>"`. One commit per source commit keeps the two histories easy to compare. The trailer is what marks a commit ported, so a port needs no entry in `ports.json`.
4. Record a decision about every Static Bloom commit you do not port, and commit `ports.json` with your work:
   - `pnpm ports skip <sha> <reason>`: it does not apply to Nyxwire.
   - `pnpm ports defer <sha> <reason>`: it waits for the owner's decision, or for later.
   - `pnpm ports todo <sha> <note>`: it should be ported, but not in this change.
   - `pnpm ports ported <sha> <commit>`: a commit ported it without a trailer, such as a squash merge.
5. This repository is public and Static Bloom is not. Keep Static Bloom's commit subjects and internals out of reasons, commit messages and code; `ports.json` stores no Static Bloom subjects (`"subjects": false`).
6. The second list comes from Static Bloom's own `ports.json`, its decisions about Nyxwire's commits. Change those in the Static Bloom repository, never from here.
