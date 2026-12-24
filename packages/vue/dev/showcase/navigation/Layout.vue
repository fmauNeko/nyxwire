<script setup lang="ts">
import { ref } from 'vue'
import {
  NwScrollArea,
  NwScrollAreaCorner,
  NwScrollAreaScrollbar,
  NwScrollAreaThumb,
  NwScrollAreaViewport,
  NwSplitterGroup,
  NwSplitterPanel,
  NwSplitterResizeHandle,
  NwTree,
  NwTreeItem,
} from '../../../src/index.js'

interface Node {
  readonly name: string
  readonly children?: Node[]
}
const regions: Node[] = [
  { name: 'North relay', children: [{ name: 'Edge 01' }, { name: 'Edge 02' }] },
  { name: 'South relay', children: [{ name: 'Edge 03' }, { name: 'Cold standby' }] },
  { name: 'Archive' },
]
const selectedNode = ref<Node>({ name: 'Edge 01' })
const expanded = ref(['North relay'])
const requests = [
  'GET /routes 200',
  'POST /keys 201',
  'GET /health 200',
  'PUT /limits 204',
  'GET /audit 200',
  'DELETE /keys/7 404',
]
</script>

<template>
  <div class="grid min-w-0 gap-12">
    <section id="tree" aria-labelledby="nav-tree" class="grid gap-4">
      <h3 id="nav-tree" class="font-display text-2xl font-semibold">Tree</h3>
      <div class="grid min-w-0 gap-6 xl:grid-cols-2">
        <NwTree
          v-slot="{ flattenItems }"
          v-model="selectedNode"
          v-model:expanded="expanded"
          :items="regions"
          :get-key="(item: Node) => item.name"
          aria-label="Relay regions"
        >
          <NwTreeItem
            v-for="item in flattenItems"
            :key="item._id"
            v-bind="item.bind"
            :has-children="item.hasChildren"
            >{{ item.value.name }}</NwTreeItem
          >
        </NwTree>
        <div class="grid content-start gap-4">
          <p class="text-sm text-fg-muted">
            Selected node:
            <span class="font-semibold text-fg">{{ selectedNode?.name ?? 'None' }}</span>
          </p>
          <NwTree
            v-slot="{ flattenItems }"
            :items="regions"
            :get-key="(item: Node) => item.name"
            disabled
            aria-label="Locked regions"
            ><NwTreeItem
              v-for="item in flattenItems"
              :key="item._id"
              v-bind="item.bind"
              :has-children="item.hasChildren"
              >{{ item.value.name }}</NwTreeItem
            ></NwTree
          >
        </div>
      </div>
    </section>

    <section id="scroll-area" aria-labelledby="nav-scroll" class="grid gap-4">
      <h3 id="nav-scroll" class="font-display text-2xl font-semibold">Scroll area</h3>
      <NwScrollArea type="always" class="h-48 max-w-xl border border-line bg-canvas-subtle">
        <NwScrollAreaViewport role="region" aria-label="Request feed"
          ><ul class="min-w-160 divide-y divide-line">
            <li
              v-for="(request, index) in [...requests, ...requests]"
              :key="index"
              class="px-4 py-3 text-sm"
            >
              <span class="me-4 font-mono text-fg-subtle">{{
                String(index + 1).padStart(2, '0')
              }}</span>{{ request }} / north relay / served from edge cache
            </li>
          </ul></NwScrollAreaViewport
        >
        <NwScrollAreaScrollbar><NwScrollAreaThumb /></NwScrollAreaScrollbar
        ><NwScrollAreaScrollbar orientation="horizontal"
          ><NwScrollAreaThumb /></NwScrollAreaScrollbar
        ><NwScrollAreaCorner />
      </NwScrollArea>
    </section>

    <section id="splitter" aria-labelledby="nav-splitter" class="grid gap-4">
      <h3 id="nav-splitter" class="font-display text-2xl font-semibold">Splitter</h3>
      <div class="h-56 border border-line">
        <NwSplitterGroup direction="horizontal"
          ><NwSplitterPanel :default-size="35" :min-size="20" class="bg-canvas-subtle p-4"
            >Route list</NwSplitterPanel
          ><NwSplitterResizeHandle /><NwSplitterPanel :default-size="65" :min-size="20" class="p-4"
            >Inspector. Focus the grip and use the arrow keys to resize.</NwSplitterPanel
          ></NwSplitterGroup
        >
      </div>
      <div class="h-56 border border-line">
        <NwSplitterGroup direction="vertical"
          ><NwSplitterPanel :default-size="50" :min-size="20" class="p-4"
            >Live traffic</NwSplitterPanel
          ><NwSplitterResizeHandle label="Resize traffic panels" /><NwSplitterPanel
            :default-size="50"
            :min-size="20"
            class="bg-canvas-subtle p-4"
            >Archived requests</NwSplitterPanel
          ></NwSplitterGroup
        >
      </div>
    </section>
  </div>
</template>
