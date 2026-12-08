---
'@nyxwire/cli': patch
---

The `sections` filter of `get-component`, the `headings` filter of `get-docs-page` and the headings `search-docs` ranks pages on now come from one Markdown parser that skips fenced code. A `##` line in an example no longer starts a section, an outer fence stays open across a shorter fence inside it, an unclosed fence runs to the end of the page, and a last heading without a trailing newline keeps its full name.
