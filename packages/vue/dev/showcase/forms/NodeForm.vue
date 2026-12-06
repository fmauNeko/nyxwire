<script setup lang="ts">
import { AtSign } from '@lucide/vue'
import { ref } from 'vue'
import {
  NwCheckbox,
  NwField,
  NwFieldDescription,
  NwFieldError,
  NwFieldLabel,
  NwForm,
  NwInput,
  NwLabel,
  NwNumberField,
  NwRadioGroup,
  NwRadioGroupItem,
  NwSwitch,
  NwTagsInput,
  NwTagsInputClear,
  NwTagsInputInput,
  NwTagsInputItem,
  NwTagsInputItemDelete,
  NwTagsInputItemText,
  NwTextarea,
} from '../../../src/components/forms/index.js'

const host = ref<string | number>('relay-01')
const replicas = ref<number | undefined>(3)
const zone = ref('arc')
const notes = ref<string | number>('Primary relay for the arc zone.')
const tags = ref(['edge', 'canary'])
const retry = ref(true)
const terms = ref<boolean | 'indeterminate'>(false)
const submitted = ref(false)
</script>
<template>
  <section id="forms-node" aria-labelledby="forms-node-title" class="grid gap-5">
    <h3 id="forms-node-title" class="font-display text-xl font-semibold">Register a node</h3>
    <NwForm class="max-w-3xl" @form-submit="submitted = true">
      <div class="grid min-w-0 gap-6 sm:grid-cols-2">
        <NwField name="host" required>
          <NwFieldLabel>Host name</NwFieldLabel>
          <NwInput v-model="host" autocomplete="off" placeholder="relay-01"
            ><template #leading><AtSign aria-hidden="true" /></template
          ></NwInput>
          <NwFieldDescription>Unique within the cluster.</NwFieldDescription>
          <NwFieldError />
        </NwField>
        <div class="grid gap-1.5">
          <NwLabel for="node-replicas">Replicas</NwLabel>
          <NwNumberField id="node-replicas" v-model="replicas" label="Replicas" :min="1" :max="9" />
        </div>
        <div class="grid gap-3 sm:col-span-2">
          <NwLabel id="node-zone-label">Routing zone</NwLabel>
          <NwRadioGroup v-model="zone" aria-labelledby="node-zone-label" orientation="horizontal">
            <NwRadioGroupItem value="arc">Arc</NwRadioGroupItem>
            <NwRadioGroupItem value="circuit">Circuit</NwRadioGroupItem>
            <NwRadioGroupItem value="ice">Ice</NwRadioGroupItem>
          </NwRadioGroup>
        </div>
        <NwField name="notes" class="sm:col-span-2">
          <NwFieldLabel>Notes</NwFieldLabel>
          <NwTextarea v-model="notes" auto-resize />
        </NwField>
        <div class="grid gap-1.5 sm:col-span-2">
          <NwLabel for="node-tags">Tags</NwLabel>
          <NwTagsInput id="node-tags" v-model="tags">
            <NwTagsInputItem v-for="tag in tags" :key="tag" :value="tag"
              ><NwTagsInputItemText /><NwTagsInputItemDelete
            /></NwTagsInputItem>
            <NwTagsInputInput placeholder="Add a tag, then Enter" /><NwTagsInputClear />
          </NwTagsInput>
        </div>
      </div>
      <div class="flex flex-wrap items-center gap-6">
        <NwSwitch v-model="retry" label="Automatic retry" />
        <NwCheckbox v-model="terms" label="Notify the on-call operator" />
      </div>
      <button
        type="submit"
        class="inline-flex min-h-10 items-center justify-self-start rounded-md bg-primary px-5 text-sm font-semibold text-on-primary hover:glow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        Register node
      </button>
      <p v-if="submitted" role="status" class="text-sm text-success">
        Node {{ host }} registered in the {{ zone }} zone.
      </p>
    </NwForm>
  </section>
</template>
