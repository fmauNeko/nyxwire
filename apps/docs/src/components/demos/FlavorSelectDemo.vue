<script setup lang="ts">
/*
 * Island: the foundation's NwFlavorSelect on its own inside NwProvider, so it sets the page flavor
 * through useFlavor(), Auto included. On these pages window.nyxwire (the Starlight plugin's runtime)
 * owns <html>; useFlavor delegates to it and mirrors its `nyxwire:flavor` events, so this island and
 * the header select always agree.
 */
import { NwFlavorSelect, NwProvider, useFlavor } from '@nyxwire/vue'

const props = withDefaults(
  defineProps<{
    readonly status?: boolean
    readonly label?: string
  }>(),
  { status: true, label: 'Flavor' },
)

const { flavor, resolvedFlavor, isDark } = useFlavor()
</script>

<template>
  <NwProvider>
    <div class="flex flex-wrap items-end gap-x-5 gap-y-3">
      <NwFlavorSelect :label="props.label" />
      <p
        v-if="props.status"
        class="m-0 font-mono text-xs text-fg-muted"
        aria-live="polite"
        data-flavor-status
      >
        <span class="text-fg-subtle">preference</span> {{ flavor }}
        <span class="text-fg-subtle">· resolved</span> {{ resolvedFlavor }}
        <span class="text-fg-subtle">· theme</span> {{ isDark ? 'dark' : 'light' }}
      </p>
    </div>
  </NwProvider>
</template>
