<script lang="ts">
import type { TagsInputItemDeleteProps } from 'reka-ui'
import type { HTMLAttributes } from 'vue'
export interface NwTagsInputItemDeleteProps extends TagsInputItemDeleteProps {
  readonly class?: HTMLAttributes['class']
  /** Accessible name of the control. Defaults to "Remove" followed by the tag's text. */
  readonly label?: string
}
</script>
<script setup lang="ts">
import { X } from '@lucide/vue'
import { reactiveOmit } from '@vueuse/core'
import {
  TagsInputItemDelete,
  useForwardProps,
  injectTagsInputItemContext,
  injectTagsInputRootContext,
} from 'reka-ui'
import { computed, normalizeClass } from 'vue'
import { tagsInput } from '../../../theme/tags-input.js'

const props = defineProps<NwTagsInputItemDeleteProps>()
const forwarded = useForwardProps(reactiveOmit(props, 'class', 'label'))
const root = injectTagsInputRootContext()
const item = injectTagsInputItemContext()
const name = computed(() => props.label ?? `Remove ${item.displayValue.value}`)
</script>
<template>
  <TagsInputItemDelete
    v-bind="forwarded"
    :disabled="root.disabled.value || item.disabled?.value"
    :aria-label="name"
    :class="tagsInput().delete({ class: normalizeClass(props.class) })"
    ><slot><X aria-hidden="true" /></slot
  ></TagsInputItemDelete>
</template>
