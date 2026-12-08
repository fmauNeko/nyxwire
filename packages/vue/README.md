# @nyxwire/vue

Nyxwire components for Vue 3.5: more than 400 exported `Nw*` components and parts built on [Reka UI](https://reka-ui.com) (accessible, headless primitives) and styled with the Nyxwire theme for Tailwind CSS v4. Every popup (select, combobox, date and color pickers, menus, dialogs, tooltips, toasts) renders in the page DOM through portals, so the components work wherever native popups do not.

## Install

```sh
pnpm add @nyxwire/vue @nyxwire/tailwind vue
pnpm add -D vite @vitejs/plugin-vue tailwindcss @tailwindcss/vite
```

Add `@lucide/vue` too if you import icons in your own code; the components already bundle the icons they use.

## Set up the styles

The components are styled with Tailwind utilities, so your Tailwind build has to see their class names. In your main stylesheet:

```css
@import 'tailwindcss';
@import '@nyxwire/tailwind';
@import '@nyxwire/vue/tailwind.css';
```

The first line is Tailwind, the second the Nyxwire theme (tokens, the four flavors and the bundled fonts), and the third registers this package's built files as a Tailwind source. Add the Vite plugin:

```ts
// vite.config.ts
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({ plugins: [vue(), tailwindcss()] })
```

## Use the components

Import what you use (tree-shakable) and wrap the app in `NwProvider` once:

```vue
<script setup lang="ts">
import { ref } from 'vue'
import {
  NwButton,
  NwProvider,
  NwSelect,
  NwSelectContent,
  NwSelectGroup,
  NwSelectItem,
  NwSelectLabel,
  NwSelectTrigger,
  NwSelectValue,
} from '@nyxwire/vue'

const zone = ref('north')
</script>

<template>
  <NwProvider>
    <NwSelect v-model="zone">
      <NwSelectTrigger aria-label="Relay zone"><NwSelectValue /></NwSelectTrigger>
      <NwSelectContent aria-label="Relay zones">
        <NwSelectGroup>
          <NwSelectLabel>Reachable</NwSelectLabel>
          <NwSelectItem value="north">North relay</NwSelectItem>
          <NwSelectItem value="south">South relay</NwSelectItem>
        </NwSelectGroup>
      </NwSelectContent>
    </NwSelect>
    <NwButton intent="primary" cut>Deploy</NwButton>
  </NwProvider>
</template>
```

`app.use(NyxwirePlugin)` registers every `Nw*` component globally instead; that is convenient for prototypes but defeats tree-shaking.

`NwProvider` sets up Reka's configuration (SSR-safe ids, direction, locale), the tooltip provider and the toast provider:

| Prop                  | Default          | Effect                                                                |
| --------------------- | ---------------- | --------------------------------------------------------------------- |
| `v-model:flavor`      | inherited        | Flavor scoped to the subtree (`data-flavor`)                          |
| `v-model:accent`      | inherited        | Accent scoped to the subtree (`data-accent`)                          |
| `dir`                 | `'ltr'`          | Reading direction for every primitive                                 |
| `locale`              | `'en'`           | Locale for every primitive, dates included                            |
| `teleportTo`          | inherited        | Where the overlays inside render (selector or element), else `body`   |
| `tooltipDelay`        | `300`            | Tooltip open delay in ms                                              |
| `tooltipSkipDelay`    | `300`            | Time after a tooltip closes during which another opens at once, in ms |
| `toastDuration`       | `5000`           | Toast visible duration in ms                                          |
| `toastLabel`          | `'Notification'` | Words screen readers announce before each toast                       |
| `toastSwipeDirection` | `'right'`        | Swipe that dismisses a toast                                          |

A provider without `flavor` or `accent` inherits the nearest outer provider, or the flavor set on the document. Overlays read the nearest provider even when their content teleports out of the subtree; `teleportTo` renders them somewhere other than `<body>`, such as inside a section themed with its own `data-flavor`. Nested providers inherit it, and a component's own portal target wins. Every component takes a `class` prop merged with tailwind-merge, so your utilities override the defaults cleanly. `cn()` and `tv()` (tailwind-variants preconfigured with the Nyxwire merge rules) are exported for your own components.

## Components

| Family             | Components                                                                                                                                                                                                                                                                                                                                                                                          |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Foundations        | `NwProvider`, `NwFlavorSelect`, `useFlavor`, `NyxwirePlugin`, `cn`, `tv`                                                                                                                                                                                                                                                                                                                            |
| Actions and HUD    | `NwButton`, `NwButtonGroup`, `NwToggle`, `NwToggleGroup`, `NwToolbar`, `NwIconButton`, `NwBadge`, `NwChip`, `NwKbd`, `NwKeyHint`, `NwLink`, `NwCard`, `NwSeparator`, `NwAvatar`, `NwAspectRatio`, `NwSkeleton`, `NwSpinner`, `NwAlert`, `NwProgress`, `NwRating`, `NwStat`, `NwStatBar`, `NwMeter`, `NwTable`, `NwHudPanel`, `NwNeonText`, `NwCode`, `NwEmpty`, `NwList`, `NwLayout`, `NwDataTable` |
| Forms              | `NwLabel`, `NwInput`, `NwInputGroup`, `NwTextarea`, `NwField`, `NwForm`, `NwCheckbox`, `NwCheckboxGroup`, `NwRadioGroup`, `NwSwitch`, `NwSlider`, `NwNumberField`, `NwPinInput`, `NwTagsInput`, `NwTagGroup`, `NwEditable`                                                                                                                                                                          |
| Selection          | `NwSelect`, `NwCombobox`, `NwAutocomplete`, `NwListbox`                                                                                                                                                                                                                                                                                                                                             |
| Date and time      | `NwCalendar`, `NwRangeCalendar`, `NwDateField`, `NwDateRangeField`, `NwTimeField`, `NwTimeRangeField`, `NwDatePicker`, `NwDateRangePicker`, `NwMonthPicker`, `NwMonthRangePicker`, `NwYearPicker`, `NwYearRangePicker`                                                                                                                                                                              |
| Color              | `NwColorArea`, `NwColorField`, `NwColorSlider`, `NwColorSwatch`, `NwColorSwatchPicker`, `NwColorPicker`                                                                                                                                                                                                                                                                                             |
| Overlays and menus | `NwDialog`, `NwAlertDialog`, `NwSheet`, `NwDrawer`, `NwPopover`, `NwTooltip`, `NwHoverCard`, `NwDropdownMenu`, `NwContextMenu`, `NwMenubar`, `NwToaster` + `useToast`, `NwCommandPalette`                                                                                                                                                                                                           |
| Navigation         | `NwTabs`, `NwAccordion`, `NwCollapsible`, `NwNavigationMenu`, `NwPagination`, `NwBreadcrumb`, `NwStepper`, `NwTree`, `NwScrollArea`, `NwSplitterGroup`, `NwNavbar`, `NwSidenav`                                                                                                                                                                                                                     |

Compound components export their parts under the same prefix and follow Reka's anatomy (`NwDialog`, `NwDialogTrigger`, `NwDialogContent`, `NwDialogTitle`, …). Dates use `@internationalized/date` values (`CalendarDate`, `Time`), color pickers take a `Color` or color string and emit the color formatted per their `format` prop, and `NwDataTable` takes typed rows with sortable column accessors. The documentation site (`apps/docs`, section Vue) has a live example, the anatomy and the props of each main component; the showcase in `packages/vue/dev` exercises everything at once.

## Flavors and accents

`NwFlavorSelect` is a labeled select. On its own it sets the page flavor through `useFlavor()` and offers Auto, which follows the system appearance; with `v-model`, or inside a provider that scopes a flavor, it edits that flavor and lists the four flavors. `useFlavor()` gives you the same state: `flavor` (the preference, `auto` included), `resolvedFlavor`, `isDark`, `flavors` and `setFlavor()`. It sets `data-flavor`, `data-theme` and `color-scheme` on `<html>`, follows the system preference while on `auto`, and persists the choice under the `nyxwire-flavor` storage key, broadcasting every change as a `nyxwire:flavor` event. On a page that runs the Astro or Starlight flavor runtime (`window.nyxwire`), it delegates to that runtime and stays in sync with the page's own flavor select.

The flavors are `abyss` (darkest), `nocturne` (the default), `twilight` and `lumen` (light). `NwProvider` scopes a flavor (and an accent) to a subtree with `v-model:flavor` and `v-model:accent`, and any element can also scope one inline with `data-flavor="twilight"` or `data-accent="volt"`; nested scopes re-resolve, so a panel can preview a flavor without touching the rest of the page. The twelve accents are `indigo`, `iris`, `flux`, `synth`, `alarm`, `flare`, `volt`, `matrix`, `circuit`, `ice`, `arc` and `steel`.

## Toasts

Mount `NwToaster` once inside `NwProvider`, then call `useToast()` anywhere:

```ts
import { useToast } from '@nyxwire/vue'

const { toast, dismiss, toasts } = useToast()
const id = toast({
  title: 'Route deployed',
  description: 'North relay is serving traffic.',
  intent: 'success',
})
```

Options: `title`, `description`, `intent` (`primary`, `secondary`, `tertiary`, `neutral`, `info`, `success`, `warning`, `danger`), `duration` (the provider's `toastDuration` when omitted, `0` to keep it until dismissed), `action` (`{ label, onClick }`) and `icon`. `NwToaster`'s `position` is `top-right`, `top-left`, `top-center`, `bottom-right` (default), `bottom-left` or `bottom-center`.

## Server rendering and Astro

The components render on the server: `NwProvider` passes Vue's `useId` to Reka so ids match after hydration, and `useFlavor` touches `window` only after mount. In Astro, add `@astrojs/vue` and hydrate interactive components with `client:visible` or `client:load`; give each island its own `NwProvider`.

## Accessibility

Every interactive part has a visible `:focus-visible` ring, disabled states and `prefers-reduced-motion` handling; portalled popups keep focus trapped and restore it on close. Composite widgets take their accessible names from props (`label`, `triggerLabel`, `calendarLabel`, `aria-label`), so pass one whenever the visible text is not enough. The test suite runs axe-core over every family once animations have settled, renders each component under SSR, and checks keyboard paths and the 320px reflow of the whole showcase.

## For AI agents

This package ships Markdown docs for its exact version in `dist/docs/`, so coding agents can read the API instead of guessing it. Run `npx @nyxwire/cli agents-md` in your project to index them in `AGENTS.md`; [AI tools](https://nyxwire.dissidence.ovh/getting-started/ai/) also covers the agent skill, the MCP server and llms.txt.

## Development

```sh
pnpm --filter @nyxwire/vue build      # Vite library build + vue-tsc declarations
pnpm --filter @nyxwire/vue test       # Vitest: a browser project (Chromium) and an SSR project (Node)
pnpm --filter @nyxwire/vue typecheck
pnpm dev:vue                            # the component showcase in packages/vue/dev
pnpm --filter @nyxwire/vue build:showcase
```

Browser tests need Playwright's Chromium once: `pnpm --filter @nyxwire/vue exec playwright install chromium`.
