<script setup lang="ts">
import { themeScopeAttrs } from '../theme/provider.js'
import {
  ConfigProvider,
  ToastProvider,
  TooltipProvider,
  injectConfigProviderContext,
  type ConfigProviderProps,
  type ToastProviderProps,
} from 'reka-ui'
import { computed, provide, useId } from 'vue'
import type { AccentName, FlavorName } from '@nyxwire/palette'
import { themeKey, useNyxwireTheme } from './context.js'
import { provideToasts } from '../components/overlays/toast/useToast.js'

export interface NwProviderProps {
  readonly dir?: 'ltr' | 'rtl'
  readonly locale?: string
  /** Where the overlays inside render, as a selector or an element: the outer provider's target, then `body`, by default. A component's own portal target wins. */
  readonly teleportTo?: ConfigProviderProps['teleportTo']
  readonly toastDuration?: number
  /** Words read before each toast by screen readers. @default 'Notification' */
  readonly toastLabel?: string
  /** Direction of the swipe that dismisses a toast. @default 'right' */
  readonly toastSwipeDirection?: ToastProviderProps['swipeDirection']
  readonly tooltipDelay?: number
  /** How long after a tooltip closes another one opens without the delay, in ms. @default 300 */
  readonly tooltipSkipDelay?: number
}

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<NwProviderProps>(), {
  dir: 'ltr',
  locale: 'en',
  toastDuration: 5000,
  tooltipDelay: 300,
})
const flavor = defineModel<FlavorName>('flavor')
const accent = defineModel<AccentName>('accent')
const parent = useNyxwireTheme()
const parentConfig = injectConfigProviderContext(null)
const portalTarget = computed(() => props.teleportTo ?? parentConfig?.teleportTo?.value)
const scope = computed(() => ({
  flavor: flavor.value ?? parent.value.flavor,
  accent: accent.value ?? parent.value.accent,
  provided: true,
}))
provide(themeKey, scope)
provideToasts()
</script>

<template>
  <ConfigProvider
    :dir="props.dir"
    :locale="props.locale"
    :teleport-to="portalTarget"
    :use-id="useId"
  >
    <TooltipProvider :delay-duration="tooltipDelay" :skip-delay-duration="tooltipSkipDelay">
      <ToastProvider
        :duration="toastDuration"
        :label="toastLabel"
        :swipe-direction="toastSwipeDirection"
      >
        <div v-bind="{ ...$attrs, ...themeScopeAttrs(scope) }" :dir="dir" :lang="locale">
          <slot />
        </div>
      </ToastProvider>
    </TooltipProvider>
  </ConfigProvider>
</template>
