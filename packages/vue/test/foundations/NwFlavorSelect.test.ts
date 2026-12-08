import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { render } from 'vitest-browser-vue'
import type { Locator } from 'vitest/browser'
import { defineComponent, h } from 'vue'
import {
  NwFlavorSelect,
  NwProvider,
  useFlavor,
  type FlavorName,
  type UseFlavorOptions,
  type UseFlavorReturn,
} from '../../src/index.js'
import { expectNoAxeViolations, FakeMediaQuery, renderWithProvider } from '../helpers.js'

const STORAGE_KEY = 'nyxwire-flavor'

const optionValues = (select: Locator): string[] =>
  Array.from(select.element().querySelectorAll('option'), (option) => option.value)

/** A page's own select: unbound, under a provider without a flavor, in an app whose first `useFlavor()` call sets the options. */
async function renderPageSelect(options: UseFlavorOptions) {
  let flavor: UseFlavorReturn | undefined
  const Page = defineComponent({
    setup() {
      flavor = useFlavor(options)
      return () => h(NwProvider, null, () => h(NwFlavorSelect, { label: 'Page flavor' }))
    },
  })
  const screen = await render(Page)
  if (!flavor) throw new Error('useFlavor did not run')
  return { flavor, screen, select: screen.getByRole('combobox', { name: 'Page flavor' }) }
}

beforeEach(() => {
  localStorage.removeItem(STORAGE_KEY)
})

afterEach(() => {
  vi.unstubAllGlobals()
  localStorage.removeItem(STORAGE_KEY)
})

test('inherits its initial selection and emits the native select choice', async () => {
  // Typed as useFlavor's setFlavor, so the payload type must be a flavor, never undefined.
  const update = vi.fn<ReturnType<typeof useFlavor>['setFlavor']>()
  const screen = await renderWithProvider(NwFlavorSelect, {
    props: { label: 'Preview flavor', 'onUpdate:modelValue': update },
    provider: { flavor: 'twilight' },
  })
  const select = screen.getByRole('combobox', { name: 'Preview flavor' })
  await expect.element(select).toHaveValue('twilight')
  await expect.element(select.getByRole('option', { name: 'Lumen' })).toBeInTheDocument()

  await select.selectOptions('lumen')

  expect(update).toHaveBeenCalledExactlyOnceWith('lumen')
  await expectNoAxeViolations(screen.container)
})

test('the explicit model takes precedence over the scope and disabled reaches the native control', async () => {
  const screen = await renderWithProvider(NwFlavorSelect, {
    props: { modelValue: 'abyss', disabled: true },
    provider: { flavor: 'lumen' },
  })

  const select = screen.getByRole('combobox', { name: 'Flavor' })
  await expect.element(select).toHaveValue('abyss')
  await expect.element(select).toBeDisabled()
})

test('a bound select outside any flavor scope lists the four flavors and leaves the page alone', async () => {
  // Typed as a scope's own setter: the payload stays a flavor name, never 'auto'.
  const update = vi.fn<(flavor: FlavorName) => void>()
  const screen = await renderWithProvider(NwFlavorSelect, {
    props: { modelValue: undefined, 'onUpdate:modelValue': update },
  })
  const select = screen.getByRole('combobox', { name: 'Flavor' })
  await expect.element(select).toHaveValue('nocturne')
  expect(optionValues(select)).toEqual(['abyss', 'nocturne', 'twilight', 'lumen'])

  await select.selectOptions('lumen')

  expect(update).toHaveBeenCalledExactlyOnceWith('lumen')
  expect(localStorage.getItem(STORAGE_KEY)).toBeNull()
})

test('the page select stores the preference, and Auto follows the system appearance live', async () => {
  const media = new FakeMediaQuery(false)
  const target = document.createElement('div')
  const { screen, select } = await renderPageSelect({ target, matchMedia: () => media })
  await expect.element(select).toHaveValue('auto')
  expect(optionValues(select)).toEqual(['auto', 'abyss', 'nocturne', 'twilight', 'lumen'])

  await select.selectOptions('lumen')
  expect(target.dataset['flavor']).toBe('lumen')
  expect(localStorage.getItem(STORAGE_KEY)).toBe('lumen')

  await select.selectOptions('auto')
  expect(localStorage.getItem(STORAGE_KEY)).toBe('auto')
  expect(target.dataset['flavor']).toBe('nocturne')
  media.set(true)
  expect(target.dataset['flavor']).toBe('lumen')
  media.set(false)
  expect(target.dataset['flavor']).toBe('nocturne')
  await expect.element(select).toHaveValue('auto')
  await expectNoAxeViolations(screen.container)
})

test('the page select shows a preference that useFlavor sets elsewhere', async () => {
  const { flavor, select } = await renderPageSelect({
    target: document.createElement('div'),
    matchMedia: () => new FakeMediaQuery(false),
  })

  flavor.setFlavor('twilight')

  await expect.element(select).toHaveValue('twilight')
})

test('with the Astro flavor runtime, the page select mirrors it and hands it the choice', async () => {
  let preference = 'nocturne'
  const resolve = () => (preference === 'auto' ? 'lumen' : preference)
  const runtime = {
    getFlavor: () => preference,
    resolve,
    setFlavor: vi.fn((next: string) => {
      preference = next
      const detail = { flavor: next, resolved: resolve(), theme: 'dark', accent: null }
      document.dispatchEvent(new CustomEvent('nyxwire:flavor', { detail }))
    }),
  }
  vi.stubGlobal('nyxwire', runtime)
  const screen = await renderWithProvider(NwFlavorSelect)
  const select = screen.getByRole('combobox', { name: 'Flavor' })
  await expect.element(select).toHaveValue('nocturne')

  // Another control on the page, such as the Astro FlavorSelect, changes the flavor.
  runtime.setFlavor('abyss')
  await expect.element(select).toHaveValue('abyss')

  await select.selectOptions('auto')
  expect(runtime.setFlavor).toHaveBeenLastCalledWith('auto')
  await expect.element(select).toHaveValue('auto')
})
