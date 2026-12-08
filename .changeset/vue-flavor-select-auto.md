---
'@nyxwire/vue': patch
---

`NwFlavorSelect` on its own (no `v-model`, no `@update:model-value` listener, no provider that scopes a flavor) now controls the page flavor through `useFlavor()`. It offers Auto, which stores the `auto` preference and follows the system's light or dark appearance live, and it shows a flavor chosen elsewhere on the page, by `useFlavor()` or the Astro and Starlight flavor runtimes. A select bound to a flavor, listened to, or inside a flavor scope still lists the four flavors, and its `update:modelValue` payload is still a flavor name.
