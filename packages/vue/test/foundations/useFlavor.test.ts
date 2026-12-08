import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { render } from 'vitest-browser-vue'
import { defineComponent, h, isReadonly, nextTick } from 'vue'
import {
  useFlavor,
  type UseFlavorOptions,
  type UseFlavorReturn,
} from '../../src/foundations/useFlavor.js'
import { FakeMediaQuery } from '../helpers.js'

const STORAGE_KEY = 'nyxwire-flavor'

async function mountFlavor(options: UseFlavorOptions = {}) {
  let api: UseFlavorReturn | undefined
  const Harness = defineComponent({
    setup() {
      api = useFlavor(options)
      return () => h('span', api?.resolvedFlavor.value)
    },
  })
  const screen = await render(Harness)
  if (!api) throw new Error('useFlavor did not run')
  return { api, screen }
}

function makeTarget(): HTMLElement {
  const target = document.createElement('div')
  return target
}

beforeEach(() => {
  localStorage.removeItem(STORAGE_KEY)
})

afterEach(() => {
  vi.unstubAllGlobals()
  localStorage.removeItem(STORAGE_KEY)
})

test('applies data-flavor, data-theme and color-scheme to the target on mount', async () => {
  const target = makeTarget()
  const { api } = await mountFlavor({ target, matchMedia: () => new FakeMediaQuery(false) })
  expect(api.flavor.value).toBe('auto')
  expect(api.resolvedFlavor.value).toBe('nocturne')
  expect(api.isDark.value).toBe(true)
  expect(target.dataset['flavor']).toBe('nocturne')
  expect(target.dataset['theme']).toBe('dark')
  expect(target.style.colorScheme).toBe('dark')
})

test('setFlavor updates attributes and persists under nyxwire-flavor', async () => {
  const target = makeTarget()
  const { api } = await mountFlavor({ target, matchMedia: () => new FakeMediaQuery(false) })
  api.setFlavor('lumen')
  await nextTick()
  expect(api.resolvedFlavor.value).toBe('lumen')
  expect(api.isDark.value).toBe(false)
  expect(target.dataset['flavor']).toBe('lumen')
  expect(target.dataset['theme']).toBe('light')
  expect(target.style.colorScheme).toBe('light')
  expect(localStorage.getItem(STORAGE_KEY)).toBe('lumen')
})

test('restores the persisted flavor on mount and ignores garbage values', async () => {
  localStorage.setItem(STORAGE_KEY, 'abyss')
  const first = await mountFlavor({
    target: makeTarget(),
    matchMedia: () => new FakeMediaQuery(false),
  })
  expect(first.api.flavor.value).toBe('abyss')
  await first.screen.unmount()

  localStorage.setItem(STORAGE_KEY, 'not-a-flavor')
  const second = await mountFlavor({
    target: makeTarget(),
    matchMedia: () => new FakeMediaQuery(false),
  })
  expect(second.api.flavor.value).toBe('auto')
})

test('auto follows the injected media query live, using the configured defaults', async () => {
  const target = makeTarget()
  const media = new FakeMediaQuery(true)
  const { api } = await mountFlavor({
    target,
    matchMedia: () => media,
    defaults: { dark: 'twilight', light: 'lumen' },
  })
  expect(api.resolvedFlavor.value).toBe('lumen')
  expect(target.dataset['theme']).toBe('light')

  media.set(false)
  await nextTick()
  expect(api.resolvedFlavor.value).toBe('twilight')
  expect(target.dataset['flavor']).toBe('twilight')
  expect(target.dataset['theme']).toBe('dark')
})

test("setFlavor('auto') goes back to the system preference and persists 'auto'", async () => {
  const target = makeTarget()
  const media = new FakeMediaQuery(true)
  const { api } = await mountFlavor({ target, matchMedia: () => media })
  api.setFlavor('abyss')
  await nextTick()
  expect(target.dataset['flavor']).toBe('abyss')

  api.setFlavor('auto')
  await nextTick()
  expect(api.flavor.value).toBe('auto')
  expect(api.resolvedFlavor.value).toBe('lumen')
  expect(target.dataset['flavor']).toBe('lumen')
  expect(localStorage.getItem(STORAGE_KEY)).toBe('auto')
})

test('state is shared between calls inside the same app', async () => {
  const target = makeTarget()
  const seen: UseFlavorReturn[] = []
  const Child = defineComponent({
    setup() {
      seen.push(useFlavor())
      return () => h('i')
    },
  })
  const Root = defineComponent({
    setup() {
      seen.push(useFlavor({ target, matchMedia: () => new FakeMediaQuery(false) }))
      return () => h('div', [h(Child), h(Child)])
    },
  })
  await render(Root)
  expect(seen).toHaveLength(3)
  seen[2]?.setFlavor('twilight')
  await nextTick()
  expect(seen[0]?.flavor.value).toBe('twilight')
  expect(target.dataset['flavor']).toBe('twilight')
})

test('exposes flavor metadata and readonly refs', async () => {
  const { api } = await mountFlavor({
    target: makeTarget(),
    matchMedia: () => new FakeMediaQuery(false),
  })
  expect(api.flavors.map((meta) => meta.id)).toEqual(['abyss', 'nocturne', 'twilight', 'lumen'])
  expect(api.flavors.filter((meta) => meta.dark).map((meta) => meta.id)).toEqual([
    'abyss',
    'nocturne',
    'twilight',
  ])
  expect(isReadonly(api.flavor)).toBe(true)
})

test('mirrors document flavor events from the page selector', async () => {
  const { api } = await mountFlavor({ target: makeTarget(), storage: null })
  document.dispatchEvent(
    new CustomEvent('nyxwire:flavor', {
      detail: { flavor: 'auto', resolved: 'twilight', theme: 'dark' },
    }),
  )
  await nextTick()
  expect(api.flavor.value).toBe('auto')
  expect(api.resolvedFlavor.value).toBe('twilight')
  expect(api.isDark.value).toBe(true)
})

test('delegates website changes to window.nyxwire and mirrors its resolved default', async () => {
  let preference = 'auto'
  let resolved = 'twilight'
  vi.stubGlobal('nyxwire', {
    getFlavor: () => preference,
    resolve: () => resolved,
    setFlavor(value: string) {
      preference = value
      resolved = value
      document.dispatchEvent(
        new CustomEvent('nyxwire:flavor', {
          detail: { flavor: value, resolved: value, theme: 'light' },
        }),
      )
    },
  })
  const target = makeTarget()
  const { api } = await mountFlavor({ target })
  expect(api.resolvedFlavor.value).toBe('twilight')
  api.setFlavor('lumen')
  await nextTick()
  expect(preference).toBe('lumen')
  expect(api.resolvedFlavor.value).toBe('lumen')
  expect(api.isDark.value).toBe(false)
  expect(target.hasAttribute('data-flavor')).toBe(false)
  expect(localStorage.getItem(STORAGE_KEY)).toBeNull()
})

test('follows changes in the system scheme through the concrete-only Astro runtime', async () => {
  let applied = 'twilight'
  vi.stubGlobal('nyxwire', {
    getFlavor: () => applied,
    setFlavor(value: 'nocturne' | 'lumen') {
      if (value !== 'nocturne' && value !== 'lumen')
        throw new TypeError('Expected a concrete flavor')
      applied = value
      document.dispatchEvent(new CustomEvent('nyxwire:flavor', { detail: { flavor: value } }))
    },
  })
  const media = new FakeMediaQuery(true)
  const { api } = await mountFlavor({ target: null, matchMedia: () => media })
  api.setFlavor('auto')
  expect(applied).toBe('lumen')

  media.set(false)

  expect(applied).toBe('nocturne')
  expect(api.flavor.value).toBe('auto')
  expect(api.resolvedFlavor.value).toBe('nocturne')
})
