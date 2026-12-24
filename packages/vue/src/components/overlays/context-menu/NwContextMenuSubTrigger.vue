<script setup lang="ts">
import { computed, type HTMLAttributes } from 'vue'
import { reactiveOmit } from '@vueuse/core'
import { ChevronRight } from '@lucide/vue'
import { ContextMenuSubTrigger, useForwardProps, type ContextMenuSubTriggerProps } from 'reka-ui'
import { menu } from '../../../theme/menu.js'
import { cn } from '../../../utils/index.js'
import { enterSubmenu } from '../../../utils/enterSubmenu.js'

/** Item that opens a submenu (ArrowRight, Enter or hover); stays highlighted while it is open. */
export interface NwContextMenuSubTriggerProps extends ContextMenuSubTriggerProps {
  class?: HTMLAttributes['class']
  /** Indent the label so it lines up with checkbox and radio items. @default false */
  inset?: boolean
}

const props = withDefaults(defineProps<NwContextMenuSubTriggerProps>(), { inset: false })
const forwarded = useForwardProps(reactiveOmit(props, 'class', 'inset'))
const ui = computed(() => menu({ inset: props.inset }))
</script>

<template>
  <ContextMenuSubTrigger
    v-bind="forwarded"
    :class="cn(ui.item(), props.class)"
    @keydown="enterSubmenu"
  >
    <slot />
    <ChevronRight :class="ui.subIcon()" aria-hidden="true" />
  </ContextMenuSubTrigger>
</template>
