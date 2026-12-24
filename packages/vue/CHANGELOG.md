# @nyxwire/vue

## 0.1.3

### Patch Changes

- a41b772: `NwFlavorSelect` on its own (no `v-model`, no `@update:model-value` listener, no provider that scopes a flavor) now controls the page flavor through `useFlavor()`. It offers Auto, which stores the `auto` preference and follows the system's light or dark appearance live, and it shows a flavor chosen elsewhere on the page, by `useFlavor()` or the Astro and Starlight flavor runtimes. A select bound to a flavor, listened to, or inside a flavor scope still lists the four flavors, and its `update:modelValue` payload is still a flavor name.
- 1cccc7a: `NwProvider` takes `teleportTo`, a selector or element where every overlay inside it renders instead of `<body>`: dialogs, sheets, drawers, popovers, tooltips, menus, hover cards, toasts and the pickers' lists. Overlays opened in a part of the page themed with its own `data-flavor` can now render inside it, in its colors. Nested providers inherit the target, and a component's own portal target, such as `portalProps.to` on `NwSelectContent`, still wins. `NwProvider` also passes `tooltipSkipDelay`, `toastLabel` and `toastSwipeDirection` to Reka's tooltip and toast providers.
- de2f188: ArrowRight on a submenu trigger of `NwDropdownMenu`, `NwContextMenu` or `NwMenubar` always focuses the first enabled item. When the submenu opened within a millisecond, focus stayed on the submenu itself until the next arrow key.
- @nyxwire/palette@0.1.3
  - @nyxwire/tailwind@0.1.3

## 0.1.2

### Patch Changes

- 86a404c: `@nyxwire/vue` ships one module per component, as its docs say, instead of a single bundled `index.js`, so bundlers split and tree-shake it per component: a page or route that uses `NwButton` no longer loads the date pickers. `@nyxwire/vue/tailwind.css` scans every built file.
- 7a2d3e7: `NwTagsInputItemDelete` names its control after its tag by default ("Remove eu-north"), and `label` now replaces that name. With reka-ui 2.11 the control was named by the tag text alone and `label` was ignored; reka-ui 2.12, which `@nyxwire/vue` now uses, honors `label`.
- @nyxwire/tailwind@0.1.2
  - @nyxwire/palette@0.1.2

## 0.1.1

### Patch Changes

- 87c4881: `NwFlavorSelect` types its `update:modelValue` payload as a flavor, never `undefined`, so `setFlavor` from `useFlavor()` handles it directly: `@update:model-value="setFlavor"` now type-checks.
- @nyxwire/palette@0.1.1
  - @nyxwire/tailwind@0.1.1
