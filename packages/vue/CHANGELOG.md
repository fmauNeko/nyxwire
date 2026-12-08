# @nyxwire/vue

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
