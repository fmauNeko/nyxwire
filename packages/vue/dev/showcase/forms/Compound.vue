<script setup lang="ts">
import { ref } from 'vue'
import {
  NwEditable,
  NwEditableArea,
  NwEditableCancelTrigger,
  NwEditableEditTrigger,
  NwEditableInput,
  NwEditablePreview,
  NwEditableSubmitTrigger,
  NwTagGroup,
  NwTagGroupItem,
  NwTagGroupItemDelete,
  NwTagGroupItemText,
  NwTagsInput,
  NwTagsInputClear,
  NwTagsInputInput,
  NwTagsInputItem,
  NwTagsInputItemDelete,
  NwTagsInputItemText,
} from '../../../src/components/forms/index.js'

const sizes = ['sm', 'md', 'lg'] as const
const regions = ref(['arc', 'circuit', 'ice'])
const selectedRegions = ref(['arc'])
function removeRegions(values: unknown[]) {
  regions.value = regions.value.filter((value) => !values.includes(value))
}
</script>
<template>
  <section id="forms-tags-input" aria-labelledby="forms-tags-input-title" class="grid gap-5">
    <h3 id="forms-tags-input-title" class="font-display text-xl font-semibold">Tags input</h3>
    <div class="grid min-w-0 gap-6 sm:grid-cols-2">
      <NwTagsInput v-for="size in sizes" :key="size" :size="size" :default-value="['edge']">
        <NwTagsInputItem value="edge"
          ><NwTagsInputItemText /><NwTagsInputItemDelete
        /></NwTagsInputItem>
        <NwTagsInputInput :aria-label="`Tags ${size}`" placeholder="Add tag" /><NwTagsInputClear />
      </NwTagsInput>
      <NwTagsInput disabled :default-value="['locked']">
        <NwTagsInputItem value="locked"
          ><NwTagsInputItemText /><NwTagsInputItemDelete
        /></NwTagsInputItem>
        <NwTagsInputInput aria-label="Disabled tags" /><NwTagsInputClear />
      </NwTagsInput>
    </div>
  </section>
  <section id="forms-editable" aria-labelledby="forms-editable-title" class="grid gap-5">
    <h3 id="forms-editable-title" class="font-display text-xl font-semibold">Editable</h3>
    <NwEditable
      v-for="size in sizes"
      :key="size"
      :default-value="`relay-${size}`"
      activation-mode="none"
      submit-mode="enter"
      class="max-w-lg"
    >
      <NwEditableArea
        ><NwEditablePreview /><NwEditableInput :size="size" :label="`Rename relay ${size}`"
      /></NwEditableArea>
      <NwEditableEditTrigger /><NwEditableSubmitTrigger /><NwEditableCancelTrigger />
    </NwEditable>
    <NwEditable default-value="Locked record" disabled class="max-w-lg">
      <NwEditableArea><NwEditablePreview /><NwEditableInput /></NwEditableArea>
      <NwEditableEditTrigger />
    </NwEditable>
  </section>
  <section id="forms-tag-group" aria-labelledby="forms-tag-group-title" class="grid gap-5">
    <h3 id="forms-tag-group-title" class="font-display text-xl font-semibold">Tag group</h3>
    <NwTagGroup
      v-model="selectedRegions"
      selection-mode="multiple"
      aria-label="Regions"
      @remove="removeRegions"
    >
      <NwTagGroupItem v-for="region in regions" :key="region" :value="region" :text-value="region">
        <NwTagGroupItemText>{{ region }}</NwTagGroupItemText><NwTagGroupItemDelete
          :label="`Remove ${region}`"
        />
      </NwTagGroupItem>
      <NwTagGroupItem value="locked" text-value="Locked region" disabled>
        <NwTagGroupItemText>Locked region</NwTagGroupItemText><NwTagGroupItemDelete />
      </NwTagGroupItem>
    </NwTagGroup>
  </section>
</template>
