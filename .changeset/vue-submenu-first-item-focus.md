---
'@nyxwire/vue': patch
---

ArrowRight on a submenu trigger of `NwDropdownMenu`, `NwContextMenu` or `NwMenubar` always focuses the first enabled item. When the submenu opened within a millisecond, focus stayed on the submenu itself until the next arrow key.
