<script setup lang="ts">
import {
  NwProvider,
  NwScrollArea,
  NwScrollAreaScrollbar,
  NwScrollAreaThumb,
  NwScrollAreaViewport,
} from '@nyxwire/vue'

const lines = Array.from({ length: 20 }, (_, index) => ({
  id: index + 1,
  text: ['Handshake ok', 'Route announced', 'Keepalive', 'Peer rekeyed'][index % 4],
}))
</script>

<template>
  <NwProvider>
    <NwScrollArea
      type="always"
      class="h-48 w-full max-w-md rounded-md border border-line bg-canvas-subtle"
    >
      <NwScrollAreaViewport role="region" aria-label="Relay log" tabindex="0">
        <ul class="m-0 list-none divide-y divide-line p-0">
          <li v-for="line in lines" :key="line.id" class="px-4 py-2 text-sm text-fg-muted">
            <span class="me-3 font-mono tabular-nums text-fg-subtle">{{
              String(line.id).padStart(2, '0')
            }}</span>{{ line.text }}
          </li>
        </ul>
      </NwScrollAreaViewport>
      <NwScrollAreaScrollbar>
        <NwScrollAreaThumb />
      </NwScrollAreaScrollbar>
    </NwScrollArea>
  </NwProvider>
</template>
