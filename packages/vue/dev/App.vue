<script setup lang="ts">
import { accentNames } from '@nyxwire/palette'
import { ref, watch } from 'vue'
import {
  NwFlavorSelect,
  NwLayout,
  NwLink,
  NwNavbar,
  NwNavbarBrand,
  NwProvider,
  NwSelect,
  NwSelectContent,
  NwSelectItem,
  NwSelectTrigger,
  NwSelectValue,
} from '../src/index.js'
import type { AcceptableValue } from 'reka-ui'
import type { AccentName, FlavorName } from '../src/index.js'
import Foundations from './showcase/Foundations.vue'
import Actions from './showcase/Actions.vue'
import Forms from './showcase/Forms.vue'
import Selection from './showcase/Selection.vue'
import Datetime from './showcase/Datetime.vue'
import Color from './showcase/Color.vue'
import Overlays from './showcase/Overlays.vue'
import Navigation from './showcase/Navigation.vue'

const flavor = ref<FlavorName>('nocturne')
const accent = ref<AccentName>('indigo')
watch([flavor, accent], ([nextFlavor, nextAccent]) => {
  document.documentElement.dataset['flavor'] = nextFlavor
  document.documentElement.dataset['accent'] = nextAccent
})
function chooseAccent(value: AcceptableValue) {
  const found = accentNames.find((name) => name === value)
  if (found) accent.value = found
}
</script>
<template>
  <NwProvider
    v-model:flavor="flavor"
    v-model:accent="accent"
    class="min-h-dvh bg-canvas text-fg wrap-anywhere"
  >
    <header>
      <NwNavbar label="Showcase sections">
        <template #brand><NwNavbarBrand href="#main">Nyxwire</NwNavbarBrand></template>
        <NwLink href="#foundations">Foundations</NwLink>
        <NwLink href="#actions">Actions</NwLink>
        <NwLink href="#forms">Forms</NwLink>
        <NwLink href="#selection">Selection</NwLink>
        <NwLink href="#datetime">Datetime</NwLink>
        <NwLink href="#color">Color</NwLink>
        <NwLink href="#overlays">Overlays</NwLink>
        <NwLink href="#navigation">Navigation</NwLink>
      </NwNavbar>
    </header>
    <main id="main">
      <NwLayout layout="container" class="grid grid-cols-1 gap-12 py-8 sm:py-12">
        <div class="grid gap-5">
          <h1 class="font-display text-4xl font-semibold tracking-tight sm:text-5xl">
            Vue components
          </h1>
          <p class="max-w-prose text-lg text-fg-muted">
            Try the controls and switch the preview theme without resetting the examples.
          </p>
          <div class="grid max-w-lg grid-cols-2 gap-3">
            <NwFlavorSelect v-model="flavor" />
            <div class="grid gap-1">
              <label for="showcase-accent" class="text-sm font-semibold">Accent</label>
              <NwSelect :model-value="accent" @update:model-value="chooseAccent">
                <NwSelectTrigger id="showcase-accent"><NwSelectValue /></NwSelectTrigger>
                <NwSelectContent aria-label="Accents">
                  <NwSelectItem v-for="name in accentNames" :key="name" :value="name">{{
                    name
                  }}</NwSelectItem>
                </NwSelectContent>
              </NwSelect>
            </div>
          </div>
        </div>
        <Foundations />
        <Actions />
        <Forms />
        <Selection />
        <Datetime />
        <Color />
        <Overlays />
        <Navigation />
      </NwLayout>
    </main>
  </NwProvider>
</template>
