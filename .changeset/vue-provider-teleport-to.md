---
'@nyxwire/vue': patch
---

`NwProvider` takes `teleportTo`, a selector or element where every overlay inside it renders instead of `<body>`: dialogs, sheets, drawers, popovers, tooltips, menus, hover cards, toasts and the pickers' lists. Overlays opened in a part of the page themed with its own `data-flavor` can now render inside it, in its colors. Nested providers inherit the target, and a component's own portal target, such as `portalProps.to` on `NwSelectContent`, still wins. `NwProvider` also passes `tooltipSkipDelay`, `toastLabel` and `toastSwipeDirection` to Reka's tooltip and toast providers.
