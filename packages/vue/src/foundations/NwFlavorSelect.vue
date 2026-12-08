<script setup lang="ts">
import { useVModel } from '@vueuse/core'
import { flavorSelectSlots } from '../theme/flavor-select.js'
import { defaultFlavor, flavorNames, flavorMeta } from '@nyxwire/palette'
import type { FlavorName } from '@nyxwire/palette'
import { getCurrentInstance, useId } from 'vue'
import { useNyxwireTheme } from './context.js'
import { isFlavorName, isFlavorPreference } from './flavors.js'
import { useFlavor } from './useFlavor.js'
import { entry } from '../theme/shared.js'

export interface NwFlavorSelectProps {
  readonly label?: string
  readonly disabled?: boolean
  readonly modelValue?: FlavorName
}

const props = withDefaults(defineProps<NwFlavorSelectProps>(), { label: 'Flavor' })
// Declared by hand: defineModel would type the payload `FlavorName | undefined`, but the select only
// ever emits a flavor, so `@update:model-value="setFlavor"` type-checks.
const emit = defineEmits<{ 'update:modelValue': [value: FlavorName] }>()
const model = useVModel(props, 'modelValue', emit, { passive: true })
const theme = useNyxwireTheme()
const id = useId()
// A select its parent binds or listens to, or one inside a flavor scope, edits that flavor. Any other
// is the page's own control: useFlavor() stores its preference, Auto included, and takes over <html>.
const parentProps = getCurrentInstance()?.vnode.props ?? {}
const bound = ['modelValue', 'model-value', 'onUpdate:modelValue', 'onUpdate:model-value'].some(
  (key) => key in parentProps,
)
const page = bound || theme.value.flavor !== undefined ? undefined : useFlavor()

function choose(event: Event) {
  const { target } = event
  if (!(target instanceof HTMLSelectElement)) return
  if (page && isFlavorPreference(target.value)) page.setFlavor(target.value)
  else if (!page && isFlavorName(target.value)) model.value = target.value
}
</script>

<template>
  <div :class="flavorSelectSlots.root">
    <label :for="id" :class="flavorSelectSlots.label">{{ label }}</label>
    <select
      :id="id"
      :value="page ? page.flavor.value : (model ?? theme.flavor ?? defaultFlavor)"
      :disabled="disabled"
      :class="entry()"
      @change="choose"
    >
      <option v-if="page" value="auto">Auto</option>
      <option v-for="name in flavorNames" :key="name" :value="name">
        {{ flavorMeta[name].label }}
      </option>
    </select>
  </div>
</template>
