---
'@nyxwire/css': patch
---

The element defaults hold up under Tailwind's preflight, which loads into the same `base` layer before them. They sat inside `:where()`, so preflight's element selectors won: with `@nyxwire/tailwind`, a bare `h1` rendered at body size, links lost their color and underline, and prose headings lost their sizes. Element selectors now carry type specificity, so these defaults win on source order and any class still beats them. Tailwind apps also get Nyxwire's line height (`--nw-leading-normal`), two-space tabs, `strong` at weight 600, code at 0.875em and Nyxwire's focus ring in Firefox, as plain-CSS pages already did.
