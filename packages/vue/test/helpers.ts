import axe, { type RunOptions } from 'axe-core'
import { type Component, defineComponent, h, useAttrs } from 'vue'
import { type ComponentRenderOptions, render, type RenderResult } from 'vitest-browser-vue'
import NwProvider from '../src/foundations/NwProvider.vue'

type ComponentProps<C> = C extends new (...args: never[]) => { $props: infer P }
  ? NonNullable<P>
  : Record<string, unknown>
/** Slot and global options do not depend on the component type in @vue/test-utils. */
type MountOptions = ComponentRenderOptions<Component, Record<string, unknown>>

export interface RenderWithProviderOptions<C> {
  /** Props forwarded to the rendered component. */
  props?: Partial<ComponentProps<C>> & Record<string, unknown>
  /** Extra attributes (class, data-*, aria-*) forwarded to the rendered component. */
  attrs?: Record<string, unknown>
  /** Slots forwarded to the rendered component. */
  slots?: MountOptions['slots']
  /** Props for the wrapping NwProvider (flavor, accent, dir, locale, tooltip/toast settings). */
  provider?: ComponentProps<typeof NwProvider>
  /** Extra `global` mount options (plugins, stubs, provide…). */
  global?: MountOptions['global']
}

/**
 * Render `component` inside `NwProvider` using vitest-browser-vue.
 * Props and attrs are passed as attributes to a forwarding wrapper, so `rerender()` works.
 */
export async function renderWithProvider<C extends Component>(
  component: C,
  options: RenderWithProviderOptions<C> = {},
): Promise<RenderResult<Record<string, unknown>>> {
  const { props = {}, attrs = {}, slots, provider = {}, global } = options
  const Wrapper = defineComponent({
    name: 'RenderWithProviderWrapper',
    inheritAttrs: false,
    setup(_, { slots: wrapperSlots }) {
      const forwarded = useAttrs()
      return () => h(NwProvider, provider, () => h(component, { ...forwarded }, wrapperSlots))
    },
  })
  const mountOptions: MountOptions = {
    attrs: { ...attrs, ...props },
    ...(slots ? { slots } : {}),
    ...(global ? { global } : {}),
  }
  return render(Wrapper, mountOptions)
}

/** A `matchMedia` result for `useFlavor({ matchMedia })`; `set()` plays a change of the system appearance. */
export class FakeMediaQuery {
  matches: boolean
  private readonly listeners = new Set<(event: { matches: boolean }) => void>()
  constructor(matches: boolean) {
    this.matches = matches
  }
  addEventListener(_type: 'change', listener: (event: { matches: boolean }) => void): void {
    this.listeners.add(listener)
  }
  removeEventListener(_type: 'change', listener: (event: { matches: boolean }) => void): void {
    this.listeners.delete(listener)
  }
  set(matches: boolean): void {
    this.matches = matches
    for (const listener of this.listeners) listener({ matches })
  }
}

export interface AxeOptions {
  /** Rule ids to disable for this call only (e.g. `['color-contrast']`). */
  disableRules?: readonly string[]
  /** Raw axe-core run options merged last. */
  runOptions?: RunOptions
}

/**
 * axe derives contrast from rendered opacity, so a popup still running its enter animation reads as
 * low contrast. Wait for every finite animation in the audited subtree; infinite ones (spinners,
 * shimmer) never settle and are skipped. A cancelled animation rejects with AbortError: that is settled.
 */
async function settleAnimations(element: Element): Promise<void> {
  const finite = element
    .getAnimations({ subtree: true })
    .filter((animation) =>
      Number.isFinite(animation.effect?.getComputedTiming().endTime ?? Number.POSITIVE_INFINITY),
    )
  await Promise.all(
    finite.map((animation) =>
      animation.finished.then(
        () => undefined,
        (error: unknown) => {
          if (!(error instanceof DOMException && error.name === 'AbortError')) throw error
        },
      ),
    ),
  )
}

/** Run axe-core on `element` once its animations settle and fail listing every violation's rule id and targets. */
export async function expectNoAxeViolations(
  element: Element,
  options: AxeOptions = {},
): Promise<void> {
  await settleAnimations(element)
  const rules: Record<string, { enabled: boolean }> = {}
  for (const id of options.disableRules ?? []) rules[id] = { enabled: false }
  const results = await axe.run(element, { rules, ...options.runOptions })
  const report = results.violations.map((violation) => {
    const targets = violation.nodes.map((node) => node.target.join(' ')).join(', ')
    return `${violation.id} (${violation.impact ?? 'n/a'}): ${violation.help} -> ${targets}`
  })
  if (report.length > 0) {
    throw new Error(`axe found ${report.length} violation(s):\n${report.join('\n')}`)
  }
}
