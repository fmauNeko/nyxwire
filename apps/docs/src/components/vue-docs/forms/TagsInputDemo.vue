<script setup lang="ts">
import { ref } from 'vue'
import {
  NwProvider,
  NwTagsInput,
  NwTagsInputClear,
  NwTagsInputInput,
  NwTagsInputItem,
  NwTagsInputItemDelete,
  NwTagsInputItemText,
} from '@nyxwire/vue'
const regions = ref(['eu-north', 'us-east'])
</script>

<template>
  <NwProvider>
    <NwTagsInput v-model="regions" class="w-full max-w-sm">
      <NwTagsInputItem v-for="region in regions" :key="region" :value="region">
        <NwTagsInputItemText /><NwTagsInputItemDelete />
      </NwTagsInputItem>
      <NwTagsInputInput aria-label="Failover regions" placeholder="Add a region, then Enter" />
      <NwTagsInputClear />
    </NwTagsInput>
  </NwProvider>
</template>
